import {street,west,east} from '../districts/street.mjs'
import {flat,low,light,yes,no,weapon} from '../author.mjs'
import {interior,part,person,readouts,desk,shade,upright,bulk,bulb,rail,retained} from './plans.mjs'
import {pocket,job} from './counter.mjs'

// South depot and No. 3 retain every original prop and cell, including
// Pride's practice supper, the lift bell and the older wash boss (r-bess).
// Halpern is a different person. She is down at the machine floor.
export function railhead(root,reg,link){
  pocket(root,{'map-three':'Cylinder · South camp',weight:'Unfiled brass lunch weight',ledger:'Assay leak ledger',
    'yard-key':'Order key · local clearance',axle:'Bent wheelbarrow pin',ore:'Title to the mine shift',
    'water-key':'Paz’s water gate key',vote:'Assay office · countersigned weights'})
  job(root,'gold','The Weight of Gold','Two mine-cage runs on the books, but three lunch tins packed—someone is running an off-the-books crew.',[
    ['Compare the extra lunch ticket against the test scale at the depot.',yes('weighed')],
    ['Trace the gold dust to the assay office on No. 3 siding.',yes('leak')],
    ['Ride the No. 3 mine cage down to the machine floor and find the hidden survey cylinder.',yes('ore-tap')],
    ['Collect the other two town survey cylinders, then return to Redding’s condemned rail yard.',yes('yard-result'),yes('ore-tap')]
  ],{cut:'You severed the starter wire—the last two rail cars went quiet, though the first two had already burned.',
    endured:'The fourth rail car stopped at the white line. Check who survived back at the siding.',
    missed:'The condemned yard ran its fire drill without you, and the case number went straight to the bank.'})
  const b=retained(root,reg,'platform')
  const line=no('line-gone')
  person(root,b,'ladle','Lindqvist','Serving the line','Vest',-3.31,14.69,
    'A split knuckle stains her hand—she angles the soup ladle so the blood stays on her side.',{
      ...weapon('pistol',1,14,57),hp:45,when:{all:[line,no('beatrice-held'),no('beatrice-fled')]},faction:'underwriters',
      onDeath:{set:{'beatrice-dead':true}},dir:2})
  person(root,b,'cooper','Fen','Cooper','Jacket',-5.02,13.13,
    'A one-handed barrel-maker holding two soup bowls, the second wrapped tightly in a spare shirt.',{when:line,dir:0,appearance:'C'})
  person(root,b,'spoons','Ivy','Last in line','Skirt',-.85,14.63,
    'A bundle of tin spoons hangs from her belt in a mesh net, each bowl stamped with a different face.',{when:line,dir:4})
  person(root,b,'off-shift','Paz','Off duty','Leather',-.44,15.84,
    'An off-duty guard whose right sleeve is starched so stiff it won’t bend at the elbow.',{when:line,ai:'guard',hp:37,appearance:'B',...weapon('pistol',2,17)})
  person(root,b,'vern','Vern Harlan','Water surveyor','LongHairJacket',3.03,12.41,
    'Vern barely puts weight on his left heel, pinning down a rolled survey map with the butt of his hunting rifle.',{
      ...weapon('huntingRifle',2,15,70),appearance:'D',hp:43})
  person(root,b,'cassidy','Cass','Cassidy Caravans','Vest',8.82,13.88,
    'A folded caravan freight bill is tucked inside the cracked brim of Cass’s hat.',{hp:38,dir:4,...weapon('huntingRifle',2,20,64)})
  // All three forms of access survive an absent clerk. This is the same
  // calibration bench used by the night porter, not a second set of shims.
  part(root,b,'fare','Survey on a bench','The shift ledger logs only two mine-cage runs, yet a lunch ticket for a third run is tucked under the binding string.','r-tins','Compare')
  part(root,b,'embark','Cassidy test scale','A bright fleck of gold dust glints beneath the weigh pan—nobody bothered sweeping this side of the scale.','r-weigh','Weigh')
  part(root,b,'stove','Guard pot','A smaller cookstove tucked behind the serving hatch; the stew inside is thick enough to stand a fork upright.','r-pot','Serve')
  part(root,b,'fork','Freight stop','Weary travelers sit perched on grain sacks, tiny muddy boot prints clustered around the loading fork.','r-haul','Lift')
  const s=retained(root,reg,'siding')
  part(root,s,'assay-balance','Sly O’Malley’s night safe','A heavy combination dial sits hidden beneath the scale pan, each working number dabbed with yellow paint.','r-safe','Turn')
  part(root,s,'chance','Wash rail','A neat stack of clean towels beside the lone iron wheel of a child-sized wheelbarrow.','r-stretcher','Wash')
  person(root,s,'rail-wash','Lindqvist','Wash rail','Vest',12.83,12.01,
    'Red dye from her cuffs has started bleeding down her damp sleeves.',{...weapon('pistol',1,14,57),hp:45,when:yes('wash-present'),dir:4,
      faction:'underwriters',onDeath:{set:{'beatrice-dead':true}}})
  part(root,s,'cart','Wagon with a false bottom','A freight wagon with a false floor—two deep steps for adults, and five tiny toe-holds scratched into the third board.','r-search','Search')

  const c=interior(root,reg,'redding','jack','No. 3 · Machine floor','adit',-1,[-2,5,13,8])
  c.wall('grate',3,5,'v',['safety-v'])
  c.wall('pump',3,10,'v',['safety-v'])
  c.lay([['valve','hand-valve',2.46,7.57,shade],['fly','winder-wheel',8.87,5.95,desk],
    ['mill','reciprocating-pump',.08,5.91,bulk],['oil','oil',.12,6.67,flat],['vice','toolchest',6.1,6.07,upright],
    ['tap','dial-panel-u',6.42,10.32,bulb()],['box','lever',7.61,10.3,shade],
    ['shoes','coal-spall',9.61,10.16,flat],['steel','halfshaft',4.64,7.24,low],
    ['post','cantilever-beam',4.86,7.37],['fold','stool',1,9.5,low],
    ['lift','grey-cage',4.88,10.72,upright],['wet','long-drain',.07,10.86,flat],
    ['cage','call-bell-standard',3.52,11.45,bulb(.58)]])
  for(let u=-2;u<11;u++)c.floor(u,8,'narrow-tram-channel')
  c.lamp('wet-lamp',-.77,6.62,'oil-light')
  part(root,c,'tap','Cage counter','A greasy thumbprint sits beside an inspection slot milled to the exact width of your survey cylinder.','r-tap','Compare')
  part(root,c,'valve','Sump cock','A slack length of chain drops down into the sump—the drainage culvert to the ore yard looks wide enough to crawl through.','r-jack','Turn')
  readouts(c,[['steel','Drill steel','A dozen heavy hammer dents scar the butt end—it took more than one miner to wedge this lift cage shut.'],
    ['vice','Tools on a raft','Oak-handled mine tools lashed into a tight bundle with wire, like someone is bracing for a flood.']])
  person(root,c,'halpern','Bess Halpern','Strike at the lift','Vest',4.42,8.21,
    'Bess rests one palm on the wedged drill steel, her thumb poised right over the release catch.',{dir:1,hp:31})
  person(root,c,'shift-buyer','Pit factor','Bishop’s pit buyers','Jacket',-.5,8.2,
    'A buyer in polished boots holding a clipboard of miners’ names with a blank price column beside them.',{appearance:'A',faction:'buyers'})
  c.finish(7.81,8.75)
  link('siding',[8.43,7.81,.53],'jack',[9,9.2,-.24],3,{out:'No. 3 cage · Machine floor',back:'Cage · No. 3 siding'})
  link('jack',[-.9,11.74,2.86],'drift',[6.63,15.08,.61],5,{out:'Crawl the sump',back:'Sump · machine floor'})

  const x=street(root,reg,'redding','bullion','Redding · Bullion road',{surface:'ore',main:11,via:'west',cross:8,spur:'south'})
  x.block('patrol','guard',-3,4)
  x.block('lease','bolt',9,16)
  x.lay([['cut','truck',7.4,11.24,bulk],['axe','jack',6.52,11.98,low],
    ['bar','empty-box',9.22,11.7,low],['heat','camp-coals',8.64,10.47,{...flat,...light()}],
    ['safe','rock',3.76,11.6,{foot:[74,32]}],['mask','rock',2.64,10.48],
    ['hinge','steel-locker-reverse',13.22,8.26],['crest','mine-rubble-fan',12.72,10.58],
    ['cut2','burnt-frame',1.12,17.65],['cloth','blanket',.28,16.3,flat]])
  part(root,x,'cut','Armored carrier','A wide streak of yellow warning paint smears the carrier’s belly, fresh cutting-torch scores gouged into the steel footplate.','r-truck','Look under')
  readouts(x,[['lease-bed','Torn blanket','Two body-shaped hollows pressed into the torn blanket with an oily S-stain between them—someone slept here with a rifle across their chest.'],
    ['patrol-key','Locker','The lower locker door is choked with red ore dust. Beside the top hinge, a tiny shard of mirror is angled to watch the road.']])
  for(const [key,u,v,dir] of [['west',5.71,9.53,3],['east',10.31,12.55,5]])
    x.local(key,'Brotherhood knight','Cutting detail','T51b',u,v,'“We’ve got a prisoner pinned under the truck cab. Stand back and don’t touch the axle.”',
      null,{when:yes('cutting'),faction:'knights',ai:'guard',hp:74,dir,...weapon('laserRifle',11,45,73)})
  x.lamp('marker',8.25,16.14)
  x.finish(3.18,11.33)
  link('siding',[15.44,12.47,-.24],'bullion',west,13)

  const y=street(root,reg,'redding','condemned','Redding · Condemned car yard',{surface:'ash',main:12,cross:5,via:'west'})
  y.block('box','yardoffice',-2,4)
  y.block('bunk','lodgings',8,17)
  for(const row of [9,14])rail(y,'rail-'+row,-8,row,26)
  y.lay([['signal','signal-back',2.39,10.52,bulb()],['ladder','hook-ladder',-.92,9.02,shade],
    ['crossing','bundle-of-long-rails',-.21,13.5,desk],['tank','bound-storage-tank',-1.91,16.29,bulk],
    ['stairs','metal-step-and-rail',-.88,16.96,desk],['gondola','hopper',5.64,9.12,bulk],
    ['block','tanker',10.17,9.09,bulk],['bunk-car','hopper',6.14,14.03,bulk],
    ['pod','tanker',11.78,14,bulk],['lever','lever',8.37,11.74,shade],
    ['net','stool',-.31,16.88,low],['cable','feed-pipe',7.89,10.63,low],
    ['mail','truck',2.3,17.47,bulk],['stain','oil',5.76,9.57,flat]])
  y.wall('sacks',-5,11,'u',['wire-corral','wire-corral'])
  y.wall('end',12.91,10.83,'v',['safety-v'])
  for(let i=0;i<4;i++){
    const u=4.4+(i%2)*5.63,v=i<2?9.8:14.74
    y.on('warning-'+i,'red-pilot-light',u,v,bulb(.57))
    y.on('scorch-'+i,'scorch',u+.1,v+.22,{...flat,effectFlag:'burn-'+i})
    y.on('smoke-'+i,'camp-coals',u+.61,v+.03,{...flat,effectFlag:'burn-'+i,...light(.84)})
  }
  part(root,y,'signal','Rail board','Four brass warning bells bolted to a single crossbar. A tin placard above them reads VACANT.','yard-board','Listen')
  part(root,y,'lever','Control lead','A steel control cable runs across both fire doors—hanging just too high to grab from ground level.','yard-lead','Climb')
  part(root,y,'stairs','Tower ladder','The steel rung just below the tower platform has snapped clean off.','yard-steps','Climb')
  part(root,y,'mail','Mail truck','An idling mail truck with a pair of heavy leather driving gloves still laid across the steering wheel.','yard-truck','Drive')
  readouts(y,[['ladder','Ladder','A narrow hook-ladder: cargo tags go up the right rail, people climb down the left—barely room for two at once.'],
    ['bunk-tray','Hot meal','A tin lid sits over the stew pot, coated in an undisturbed week of coal dust.']])
  y.local('yardmaster','Yardmaster','Revenue test','Jacket',-.5,7.43,'“How do you tell a fire drill from the real thing? In a drill, they tell you when to stand up.”',
    null,{when:{any:[yes('beatrice-dead'),yes('beatrice-held')]},faction:'underwriters',...weapon('pistol',1,16)})
  y.finish(-3.28,12.62)
  link('siding',[-8.06,15.25,2.9],'condemned',east,2)
  link('platform',[6.58,9.79,-.24],'condemned',west,4)
}
