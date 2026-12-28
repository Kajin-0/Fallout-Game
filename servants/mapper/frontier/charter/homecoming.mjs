// IV. The upper and lower routes meet at the machinery. The chamber is
// the SAME registered footprint, brass heel strips, sight lines, desks
// and spawn as the Second Auction, redressed for the returning party.
import {east,west,north,south} from '../districts/street.mjs'
import {flat,low,yes,no,weapon,repeat} from '../author.mjs'
import {quarter,desk,shade,upright,bulk,bar,bulb,left,top,right,foot,rail} from './plans.mjs'
import {job,pocket} from './counter.mjs'
import {page} from '../../project.mjs'

function chamber(root,{amend}){
  const m=structuredClone(page(root,'chamber'))
  delete m.district
  Object.assign(m,{id:'heels',title:'Vault City · Under the golden light',site:'city',actors:[],exits:[],triggers:[]})
  for(const o of m.objects){delete o.counter;delete o.detail}
  root.maps.push(m)
  const b=amend('heels')
  b.task('at-auction-lectern','Brass strike plate','The same two heel scuffs mark the plate from last time, and the second one gouges straight through to the marble.','Step up')
  b.task('at-chamber-relay','Vault 8 · Registrar','A narrow slot waits for a witness’s thumb beside a wider slot for your stamped cylinder.','Apply')
  b.task('at-chamber-hatch','Pump-room cover','Thin wisps of steam hiss through a crack in the metal, whistling whenever a heel steps on it.','Inspect')
  b.story('at-chamber-exit-door','Ceremonial doors','Everyone enters through the same doors, yet the plush carpet wears thin much faster on the left.')
  function officer(id,name,office,skin,u,v,description,options={}){
    b.talk('seat-'+id,name,office,skin,u,v,description,{when:yes('in-'+id),scale:.9,...options})
  }
  officer('civil','Marsh','Reformist','Skirt',4.56,1.12,'A blue thumbprint stains the pad where her Council ring ought to be.')
  officer('tally','Swanson','Auction clerk','Jacket',5.2,2.7,'He still keeps your old auction ticket in his hand.',{appearance:'A'})
  officer('brass','Castellano','NCR observer','Leather',8,4.6,'The edge of his ammo pouch has worn clean through to its tin lining.',
    {dir:4,...weapon('pistol223',2,20,78)})
  officer('curve','Halvorsen','First Citizen bloc','Jacket',7.6,2.2,'He keeps rubbing the tip of his third finger.',{appearance:'B'})
  officer('chair','Mercer','Proconsul','Jacket',9,4.85,'His chair has to sit sideways just to see the visitors.',{appearance:'B'})
  officer('seal','Registrar','Vault 8','Peasant',8.94,2.47,'He wears one patent-leather glove and refuses to touch anything with his bare hand.')
  officer('bonded','Bonded alternate','Vault 8','Peasant',8.94,2.47,'The Vault 8 reserve seal hangs suspended in a small sling.')
  return b
}
const cold={...shade,lamp:{color:'cool',strength:.76,radius:175}}
const red={...shade,lamp:{color:'red',strength:.89,radius:163,backup:true}}
const sentry={ai:'guard',...weapon('huntingRifle',4,31,64),hp:45,faction:'underwriters'}
export function homecoming(root,reg,link){
  pocket(root,{'birth-key':'Key · Proof of Life','coils':'Copper starter windings','stamped':'Served eviction Notice','civic':'Restored tenant tag','jack-handle':'Heavy service jack'})
  job(root,'bell','The 2274 Charter','A guard change, a barrel of fuel, and a citizen who misplaced their own obituary.',[
    ['Check the watch clock at the waiting line and choose how to get inside.',yes('watching')],
    ['Cross the launch bridge or lower tunnels to reach the plant below the dome.',yes('through'),yes('watching')],
    ['Shut down the reclamation works—a Council vote can’t call back a launched frame.',yes('quiet'),yes('through')],
    ['Decide who gets the municipal keys once the works are cold.',yes('signed'),yes('quiet')]
  ],{open:'The first clean ledger walked right out of the Council Chamber.',shadow:'The night drivers hold the route now.',
    bell:'The freed shifts put the wounded to a vote.',annex:'The NCR supply train rolled straight through the gates.',
    chief:'Your first executive appointment was in the Labor office.'})

  const district=quarter(root,reg,'city',link)
  const {lane,hall,way}=district
  district.amend('scales').task('brass','Scale printer · Toll notary',
    'A steel imprint tube runs straight through the tollbooth wall beside a row of notarized signatures, most of them crossed off.','Call')
  const g=lane('stones','Vault City · The waiting line',{surface:'public',main:11})
  g.block('kettle','mess',-3,4)
  g.block('watch','guard',8,5)
  g.wall('face',6.7,16,'u',repeat('stonework',4))
  g.wall('wall',1,16,'v',repeat('sandstone-v',2))
  g.furnish([
    ['place','stones',5.63,12.5,flat,'Place in line','A boy nudges a marker stone forward a foot at a time while the whole line behind him waits.','Watch'],
    ['bench','hall-bench',8.46,10.7,desk],['grille','iron-grate',6.42,14.6,flat,'Grille','A cord tied to air-filter paper tugs the wrong way down the drain grate.','Pull'],
    ['board','way-board',3.1,9.7,bulb(),'Watch clock','Tonight’s orders are chalked on the slate, with a separate column waiting for tomorrow.','Read'],
    ['tube','call-bell-standard',2.24,13.18,shade,'Serving line','Two soup queues stand side by side, each convinced the other line gets the meat.','Call'],
    ['guard','hall-post',6.9,15.96,upright],['pot','potting-bed',8.26,15.98,desk],
    ['alarm','dial-panel-u',-.06,15.07,cold,'Inspection reader','Five indicator lights glow behind five narrow cylinder cuts, with a dump handle leading below.','Examine'],
    ['gate','metal-step-and-rail',4.53,17.38,low,'Brass visitor rail','To the left, wet tracks lead down to the cellar grilles; to the right lies the guard entry.','Wait'],
    ['trough','long-drain',-.87,11.5,flat],['pails','bucket-lid',-.48,11.13,low]])
  g.talk('wash-count','Elder Salma','Wash line','Skirt',-1.1,12.53,
    'She tallies the laundry count without once looking up.',{when:yes('salma-here')})
  g.talk('posting','Stark','Inner Gate','Combat',8.7,9.8,
    'His Inner Gate sergeant’s insignia is still pinned to his chest.',{when:yes('in-posting'),...weapon('pistol',5,40,78),hp:64})
  g.talk('brace','Relief captain','Changing watch','Combat',6.31,16.8,
    'Four empty soup-pan hooks dangle from a ring at his belt.',{when:yes('in-brace'),...weapon('pistol',5,40,73),hp:54})
  g.finish(4,9)
  way('scales',[7.1,11.5,-.24],'stones',north,7,{require:[yes('return-die'),'The gate guard demands a complete five-cut return impression first.'],
    returning:[no('watching'),'The relief shift has already moved inside—head into the works.']})
  const b=chamber(root,district)
  way('stones',south,b.m.id,[5.7,8.1,1.18],2,{require:[yes('stairs'),'The public entrance is barred. Try the visitor rail first.']})
  const gallery=hall('salver','Council · The service balcony','marble',1)
  gallery.wall('bench',3.77,6,'v',['sandstone-v'])
  gallery.wall('balcony',6,11,'u',['pane-u','pane-u'])
  gallery.furnish([
    ['dinner','clean-steel-desk',-.18,7.35,desk,'Serving table','The good silverware sits at the guests’ end so everyone can watch who gets served first.','Set out'],
    ['bin','steri-bin',.24,8.14,low],['trays','hall-bench',7.64,7.45,desk],
    ['phone','comm-box',6.22,6.66,cold,'Valve telephone','The brass handle feels warm, and you can look straight down at the starter coils from here.','Call'],
    ['gate','lever',5.43,10.46,upright,'Balcony brake','A heavy iron chain runs from this brake wheel to the steel launch bridge over the grilles.','Crank'],
    ['meal','clean-steel-desk',1.42,10.78,desk,'Service hatch','The latest audit tickets sit stacked by the hatch with the freight drivers’ names written on them.','Open']])
  gallery.finish()
  way('heels',[2.84,3.17,-2.71],'salver',left)
  const w=hall('washback','Stacks · Cellar gates','cellar',-1)
  w.wall('sluice',2.42,5,'v',['safety-v','safety-v'])
  w.wall('east',5,10,'u',['safety-u','safety-u'])
  w.furnish([
    ['alarm','lever',1.62,8.47,red,'Steel flood grille','An alarm circuit draws live power straight off the steel grille’s insulator.','Lift'],
    ['hoops','grey-cage',.81,6.22,bulk],['cloth','runner',.69,7.07,flat],
    ['fire','iron-grate',6.41,7.52,low,'Cellar hatch','The tunnel beyond the hatch runs clear all the way to the clinic’s casualty door.','Listen'],
    ['pins','bent-lantern',8.18,8.8,bulb()],['cups','bucket-lid',2,11.6,flat],
    ['pipe','long-drain',4.6,7.7,flat]])
  w.finish()
  way('stones',west,'washback',left,2,{require:[yes('runs'),'Punch your cylinder at the waiting-line reader first.']})
  const ward=hall('stretcher','Inner Wall · Casualty door','clean',-1)
  ward.wall('alcove',4.8,5,'v',['sockets'])
  ward.furnish([
    ['steel','square-hatch',1.72,6.8,low,'Gate lock','Brass wedges brace the load-bearing posts, leaving room along one edge for a finger of blasting powder.','Set'],
    ['cord','call-bell-standard',6.27,7.51,red,'Second warning bell','Mounted just barely above the old flood waterline.','Ring'],
    ['locker','steri-bin',8.34,8.21,upright],['safe','hall-bench',6.9,9.25,desk],
    ['far','hall-bench',-1.15,10.73,desk],['front','hall-bench',.31,10.97,desk]])
  ward.finish()
  way('washback',right,'stretcher',left,2,{require:[yes('grilles'),'Open the cellar flood grilles first.']})

  // At the lock a volunteer watches an actual relief valve. The lower
  // arm rises to the same flywheel used by the inspection crew.
  const st=hall('sluice','The wet gallery','works',-2)
  st.wall('relay',1.1,9.53,'u',['safety-u','safety-u'])
  st.wall('shield',7.53,5,'v',['safety-v'])
  st.furnish([
    ['stock','hand-valve',.47,7.26,shade,'Boiler cock','Two iron rods connect to the steam lines, and the valve lever keeps straining backward.','Take hold'],
    ['relief','hand-valve',8.06,10.32,cold,'Emergency bypass','A spring-loaded bypass pedal sits below the red line—the pipe runs straight to the clinic.','Call down'],
    ['pump','reciprocating-pump',4.05,6.8,bulk],['tread','iron-grate',6.04,7.54,flat],
    ['duct','duct-column',8.7,6.66,upright],['duct-return','fan-shroud',3.24,11,bulk]])
  st.talk('wet-hire','Gate hire','Steam watch','Jacket',5.71,9.85,
    'He balances a rifle across the lip of a hot steam pipe.',{...sentry,when:no('steam-clear')})
  st.finish()
  way('stretcher',right,'sluice',left,2,{require:[yes('open-lock'),'The gate lock charge has to go off first.']})
  const mi=hall('millroom','Mill · Winding pit','works',-2)
  rail(mi,'line',-.4,7.43,11)
  mi.wall('backstop',4.4,10.17,'v',['safety-v'])
  mi.furnish([
    ['hook','winder-wheel',1.27,7.75,bulk,'Engine sling','A double loop of steel cable holds up the full weight of the engine sled.','Pull'],
    ['shaft','halfshaft',2.44,7.85,low],['floor','oil',2.89,8.05,flat],
    ['urn','grey-cage',9.13,7.5,bulk],['speaker','comm-box',6.84,10.66,red,'Pumps','Three small enamel signs hang from a peg beside the intercom—every single one reads STOP.','Listen']])
  mi.finish()
  way('sluice',right,'millroom',left,2,{require:[yes('mill'),'Nobody is holding the emergency relief valve back in the wet gallery.']})
  const dr=hall('downpipe','Hatch · Flooded run','cellar',-1)
  dr.wall('stall',1.32,5,'v',repeat('common-brick',3))
  dr.wall('gate',2.45,11,'u',['safety-u','safety-u'])
  dr.furnish([
    ['valve','hand-valve',.65,7.27,cold,'Inspection port','Five sensor needles read your cylinder to unlock the passage under the Council Chamber.','Try'],
    ['tracks','long-drain',1.24,9.98,flat],['foot','iron-grate',2.68,9.75,flat],
    ['steps','metal-step-and-rail',5.91,6.94,desk,'An open flight','Lime streaks coat the rungs. Overhead, the two brass plates dent together whenever someone steps onto the Chamber lectern.','Climb'],
    ['relay','dial-panel-u',7.89,9.91,bulb(),'Test lamp','Thick copper wires vanish straight into the transformer bank.','See']])
  dr.finish()
  way('stones',[1.2,17,.94],'downpipe',left,2,{require:[yes('runs'),'Activate the maintenance socket at the waiting-line reader first.']})
  way('washback',foot,'downpipe',top,3)
  const pot=hall('ceramics','Power and Light · Feeder room','clean',-2)
  for(const [i,id] of ['gecko','klamath','den','uplink'].entries()){
    const u=-.3+i*2.77
    pot.furnish([['column-'+id,'duct-column',u,5.92,upright],
      [id,'lever',u,7.53,i%2?red:cold,['Reactor','Caves','Warehouse','Uplink'][i]+' feeder',
        'A warning hand and double lightning bolt are painted over an older, much larger handprint.','Ground'],
      ['earth-'+id,'long-drain',u,8.36,flat]])
  }
  pot.wall('stand',3,10.8,'u',['safety-u'])
  pot.furnish([['riser','winder-wheel',1.15,10.83,desk,'White ceramic handles','Four loud warning buzzers sit wired to a ceramic drying rack.','Test'],
    ['pit','iron-grate',6.65,10.83,low],['battery','battery',8.1,11.04,shade]])
  pot.finish()
  way('downpipe',right,'ceramics',left,2,{require:[yes('indicators'),'Drop the load indicators at the inspection port first.']})
  const ac=hall('accumulator','Dead pumps · Flywheel','works',-2)
  ac.wall('bank',4.87,5,'v',['safety-v','safety-v'])
  ac.furnish([
    ['dead','reciprocating-pump',1.24,6.61,bulk],['dead-2','reciprocating-pump',2.78,6.64,bulk],
    ['whistle','hand-valve',1.45,8.68,cold,'Dead pump circuit','The valve forces the electrical load in only one direction.','Seat'],
    ['hot','bound-storage-tank',6.4,6.85,upright],['full','bound-storage-tank',7.92,6.85,upright],
    ['wheel','winder-wheel',7.01,9.54,bulk,'District return','The iron ratchet teeth on this wheel are longer than a man’s thumb.','Divert'],
    ['jack','toolchest',4.1,10.68,desk],['order','small-screen',3.02,9.69,cold,'Service reader','An open document slot rests above a cushioned stamp pad.','File']])
  ac.finish()
  way('ceramics',right,'accumulator',left,2,{require:[yes('load-down'),'Ground all four live feeds in the feeder room first.']})
  const cut=hall('knife','Starter works · The knife switch','clean',-2)
  cut.wall('hiss',5.43,9.97,'v',['safety-v'])
  cut.furnish([
    ['kill','lever',2,7.4,red,'Red emergency dump','Stamped BURN BACK TO BUS—its insulated rubber handle rotted off years ago.','Check','knife-kill'],
    ['last','dial-panel-u',5.43,6.4,cold,'Master breaker','A heavy brass breaker bar hangs between the two poles by a single loose screw.','Seal'],
    ['truck','clean-steel-desk',8.48,10.3,desk,'Municipal keys','A row of key hooks lines the desk, each paired with a town water box on the other side.','Arrange','pact'],
    ['voice','comm-box',1.18,10.6,cold,'Control','A single intercom wire runs all the way up to the balcony serving hatch.','Call','objection'],
    ['cabinet','steri-bin',5.47,10.3,upright]])
  cut.finish()
  way('accumulator',right,'knife',left,2,{require:[yes('pass-cut'),'The flywheel is still taking the district load—divert it first.']})
  way('downpipe',foot,'knife',foot,3,{require:[yes('bypass'),'The emergency bypass only opens if the primary cut fails.']})
  way('millroom',right,'knife',top,2,{require:[yes('through'),'The heavy engine sled still blocks the landing.']})
  const door=hall('paygate','Inner Gate · Pay window','marble',0)
  door.wall('pen',3,5,'v',['cast-end','sandstone-v'])
  door.furnish([['wages','clean-steel-desk',1.43,8.15,desk,'Clerk’s drawer','The official wax seal is tied on with string; the cash inside isn’t.','Check'],
    ['rifles','hall-bench',7.73,6.42,bar],['reader','small-screen',6.53,10.7,cold,'Escrow reader','A blue lamp glows behind an empty slot next to a second light that never shuts off.','Examine']])
  door.talk('watch-hire','Gate captain','Contract guard','Combat',5.9,7.83,
    'He carries a fresh roll of sealing wax strapped over each shoulder.',{...sentry})
  door.finish()
  way('stones',east,'paygate',left,3,{require:[yes('runs'),'Check in at the brass visitor rail first.']})
  const span=hall('spans','Launch bridge','works',-1)
  span.wall('near',1.25,7.63,'u',repeat('safety-u',4))
  span.wall('far',.52,10.2,'u',repeat('safety-u',4))
  span.furnish([
    ['lever','hand-brake',1.46,9.18,shade,'Bridge brake','Two locking dogs hold the bridge lever—one for each pair of hands.','Turn'],
    ['grille','iron-grate',4.13,9.2,flat],['ramp','iron-grate',4.98,9.2,flat],
    ['slot','dial-panel-u',7.65,9.05,cold,'Fraud withdrawal','Twin thumbprint pads sit beneath a mirror angled to catch both faces.','Read'],
    ['cockpit','comm-box',7.49,6.21,red,'Emergency launch handle','A break-glass cover shields the manual launch switch.','See']])
  span.talk('guard-roll','Watch sergeant','Guild detail','Leather',.57,9.9,
    'He has to bark every order twice just to be heard over the machinery.',{...sentry,when:no('span-clear')})
  span.finish(5.75,8.8)
  way('paygate',right,'spans',left,2,{require:[yes('post-key'),'Get past the gate captain at the pay window first.']})
  way('spans',top,'heels',[8.1,7.55,.25],2,{require:[yes('stairs'),'The Council gallery door is shut.'],
    returning:[yes('post-key'),'The hired watch still controls the launch bridge.']})
  const chief=hall('governor','Civic plant · Office of the Chief','works',-2,[-3,4,15,10])
  rail(chief,'runner',-1,6.64,12)
  chief.wall('ditch',5.45,4,'v',['safety-v','safety-v'])
  chief.wall('shield',5.62,10,'v',['safety-v'])
  chief.furnish([
    ['engine','reciprocating-pump',1.12,6.45,bulk,'The Chief','A stack of dispossession slips sits loaded on the feed wheel of a rail-mounted engine with a glassless driver’s cab.','Approach'],
    ['engine-b','bound-storage-tank',2.28,6.47,upright],['shroud','fan-shroud',3.1,6.54,desk],
    ['drive','winder-wheel',3.26,7.56,desk],['limit','long-drain',3.78,8.18,flat],
    ['wall','dial-panel-u',9.21,6.21,cold,'Controller','An executive order to cease all automatic releases goes into the top slot.','Issue'],
    ['chute','small-screen',6.84,7.04,shade,'Service slot','Mounted right at shoulder height—you have to step directly into the open to serve a Notice.','Serve','service'],
    ['lamp','duct-column',5.5,10.9,bulb()],['wreck','grey-cage',8.04,11.81,bulk],
    ['reel','lever',.12,11.78,red,'Emergency release','Bare metal runs uninterrupted from the lever straight into the live power bus.','Check']])
  chief.talk('rival','Lindqvist','Underwriters','Vest',8,8.77,
    'Her fingers stay curled tightly around a warm brass command key.',{when:yes('at-dial'),...weapon('pistol',1,14,57),hp:45,dir:4,
      faction:'underwriters',onDeath:{set:{'beatrice-dead':true}}})
  chief.talk('merc-detail','Guardsman','Guild detail','Combat',3.37,10.59,
    'He shades his eyes against the glare of the furnace lamps.',{...sentry,when:no('spared')})
  // The Chief is physically bolted down. A corresponding foreman can
  // come through each still-powered gate when a different return trips.
  for(const [id,text,u,v,a,z] of [
    ['gecko','NORTH',-.45,5.27,.45,5.76],['den','HOUSE',4.15,5.6,4.51,7.47],
    ['klamath','ORE',5.55,12.35,7.06,10.85],['uplink','MASTER',1.76,12.67,3.9,12.62]
  ]){
    chief.furnish([['trip-'+id,'hand-valve',u,v,red,text+' return','An armored shield guards the cutoff pivot, with one control cable running straight to the hiring gate.','Trip']])
    chief.at('watch-'+id,'Guild relief','Starter sentry','Jacket',a,z,undefined,
      {faction:'underwriters',ai:'hostile',...weapon('pistol',1,9,52),hp:19,xp:0,dir:4,when:yes('guard-'+id)})
  }
  chief.finish()
  way('spans',right,'governor',right,2,{require:[yes('through'),'Bring the launch bridge down first.']})
  way('salver',right,'governor',top,2,{require:[yes('through'),'The service balcony door is closed.']})
  way('governor',left,'knife',right,1,{require:[yes('through'),'Cross via the launch bridge.']})
}
