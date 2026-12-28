// The clerk's stairs open onto Commercial Row. The laundry and the old
// service lockers have one public entrance apiece, no bypass into the bank.
import {quarter,desk,shade,bar,bulk,upright,bulb,foot,left,right} from './plans.mjs'
import {flat,low,weapon,yes,repeat} from '../author.mjs'
import {all,no,open} from '../lines.mjs'
import {south,north} from '../districts/street.mjs'

function courthouse({hall,way}){
  const b=hall('court','Commercial Row · County archives','marble',-1,[-3,4,16,10])
  b.wall('pier',1,4,'v',['cast-end','cast-end'])
  b.wall('alcove',8,10,'v',['cast-end','cast-end'])
  b.wall('book',7,8,'u',['stonework','stonework'])
  b.furnish([
    ['line','long-drain',2.15,10.51,flat,'Sump channel','A sodden slip of paper is plastered against the grate—an old lakefront property deed.'],
    ['ink','oil',1.76,11.22,flat],['snag','loose-ironstone',2.74,11.44,flat],
    ['pad','oil',-1.2,8.13,flat],['leg','stool',-.45,7.68,shade],
    ['list','case',-.23,6.26,bar,'Glass case','A handwritten grocery list is sealed behind glass: two dozen eggs, flour, and four nice apples—with “apples” written twice.','Wade in'],
    ['shelf','files',-1.89,5,desk,'Filed petitions','The bottom six drawers are full of floodwater; the top six have minnows swimming in them.'],
    ['spout','bucket-lid',-.24,9.86,flat],['pipe','iron-coupling',.57,9.63,low],
    ['box','slat-case',9.5,6.11,desk],['bench','settee',5.26,8.56,bulk,'Public seats','Notches carved into one armrest mark how high the floodwater rose over the years.'],
    ['scale','lamp',7,5.11,bulb(.47)],
    ['desk','board-table',5.18,5.73,desk,'Transcription desk','A hot plate and two soaked paper bundles sit on the clerk’s desk, though the power light is dying.','Dry'],
    ['stairs','sheet-stairs',11,11.91,bar],['bail','chair',9.59,10.69,shade]
  ])
  for(const [id,u,v,skin] of [['ferry',10.28,10.14,'Jacket'],['bet',9.14,12.51,'Peasant']])
    b.at('court-'+id,'Scavenger','County stairs',skin,u,v,undefined,
      {faction:'salvage',ai:'hostile',hp:23,xp:12,dir:4,when:yes('mort-shot'),...id==='ferry'&&weapon('pistol',1,8,47)})
  b.finish(4,11)
  way('commercial',[15.41,12.7,-.27],'court',[4.1,12.88,.6],3)
}

function laundry({hall,way}){
  const b=hall('wringer','Electric laundry · Drying floor','works',0,[-2,5,14,8])
  b.wall('drum',3,5,'v',['rust','rust'])
  b.furnish([
    ['cold','boiler',-.44,6.49,upright,'Cold water tank','Someone has been stubbing cigarettes out in the boiler’s relief vent.'],
    ['drain','long-drain',.01,10.41,flat],['stand','racks',1.66,6.34,desk],
    ['basket','empty-slatted-box',1.5,8.46,desk,'Wicker basket','Inside the basket sit two almond shells and a pair of child’s shoes.','Lift'],
    ['spill','oil',9.25,10.85,flat],['machine','heater',9.68,6.51,bar],['lamp','oil-light',8.15,6.5,bulb(.6)],
    ['roll','sacks',5.99,9.62,bulk,'Bundles','Every laundry bundle has a name tag pinned to it except the one with a pale hand sticking out.'],
    ['mat','mattress',.51,11.52,desk,'Laundry cot','Someone cleared space on a laundry bench for a spare cot.','Rest']
  ])
  for(const [i,u,v,skin,w] of [[1,9.75,8.47,'Leather','smg10'],[2,5.45,6.4,'Jacket','pistol']])
    b.at('press-'+i,'House gun','Bishop',skin,u,v,undefined,
      {faction:'bishop',ai:'hostile',hp:32,xp:20,dir:4,when:yes('wash-guns'),...weapon(w,3,12,54)})
  b.finish(4.1,9.31)
  way('copperplate',right,'wringer',left,1)

  const c=hall('checkroom','Pawn counter · Bonded storage','cellar',-1)
  c.furnish([
    ['store','racks',1.92,6.36,desk],['locker','steel-locker-reverse',6.3,6.41,upright],
    ['bag','green-supply-case',7.78,8.94,desk,'Red cross locker','The locker’s emergency seal is a wedding band hammered into a flat oval.','Read the seal'],
    ['stool','ash-chair',8.96,7.1,shade],['lid','bucket-lid',8.67,9.84,flat],
    ['chain','iron-straps',.11,7.68,low,'Belt buckles','Seven small brass eagles sit inside a tobacco tin—someone filed the wings off every last one.'],
    ['scale','lamp',4.64,7.69,bulb()],['table','prep-table',4.12,9.87,bulk],['seat','chair',2.67,10.3,shade]
  ])
  c.finish(.63,8.89)
  way('pledges',left,'checkroom',foot,1)
}

export function errands(root,reg,link){
  // Fork the equipment line only. Keep the four household decisions,
  // condition checks and one-time rewards from the existing bend.
  const {nodes,opening}=root.dialogues['m-bend']
  const aimed=structuredClone(nodes.choice)
  aimed.text='Della aims her rifle straight at the clerk. “Told Ruthie I hadn’t touched a gun since I left.” She sights down the barrel. “You hear the things you’d let me do? You hear that word?”'
  nodes.aimed=aimed
  const arm=nodes.start.choices.find(c=>c.next==='choice')
  nodes.start.choices.unshift({...arm,next:'aimed',when:all(arm.when,yes('bend-gun'))})
  arm.when=all(arm.when,no('bend-gun'))
  opening.unshift(open(all(yes('m-bend'),yes('bend-gun'),no('m-private'),yes('m-della-here')),'aimed'))
  nodes.shot.text='He lunges for her rifle, and a single shot echoes off the creek bend. The sack of seed beans ends up in your coat pocket.'
  const q=quarter(root,reg,'reno',link)
  courthouse(q)
  laundry(q)
  const yard=q.amend('hoof')
  yard.task('road','Cattle road','A thin tripwire runs down the back of the road sign before vanishing into the tall grass.','Check')
  yard.task('stream','Water stake','A compass point has punched a tiny pinhole on either side of the creek line.','Sight')
  q.amend('siding').task('drum','Freight rollers','The freight rollers are worn smooth, and one tooth on the branding stamp sits crooked against the rest.','Compare')

  const {lane,way}=quarter(root,reg,'vault',link)
  const b=lane('porch','Freight spur · Snow line',{surface:'ore',main:11,cross:5})
  b.wall('bank',-.47,8,'u',repeat('seam-u',5))
  b.wall('riser',8,13,'v',repeat('seam-v',4))
  b.block('house','casal',8,5)
  b.furnish([
    ['floor','mat',10.73,11.52,flat],['rail','saddle-gear',9.23,11.44,low],
    ['hook','callbox',12.65,11.62,shade,'Bent mailbox','The mailbox door has been pried open so often that the sheet metal bends instead of the hinge.','Read'],
    ['rest','worn-chair',13.96,11.38,shade,'Rocker','The pale half of the rocking chair has never seen sunlight, while snow blows in over the other side.'],
    ['brush','thorns',.32,12.63,flat],['crate','boxes',-.53,15.7,bulk],
    ['drift','cobble-bank',2.04,16.24,desk],['stone','stones',1.49,16.42,flat],
    ['leg','rock',2.82,12.42,bulk],['chip','stones',1.74,11.34,flat],
    ['scuff','bare-fountain',3.03,7.71,low,'Snow basin','Soft footprints ring the rim of the basin, and broad drag marks—like a heavy hand—trail away past the pier.']
  ])
  b.finish(4.41,11.27)
  way('trestle',south,'porch',north,6,{require:[yes('past-nest'),'The highway sign swings back and catches the ledge. Listen before you cross.']})
}
