// P09. The road sees the pumps. Below the seaward wall, a pitch mark
// at the old apron gives away the protected line to the doors.
import {north,south,east,west} from '../districts/street.mjs'
import {flat,low,yes,weapon} from '../author.mjs'
import {heavy,reserve,cool} from '../settlement.mjs'
import {quarter,bar,desk,shade,bulb,bulk,left,right,top,foot} from './plans.mjs'
import {pocket,job} from './counter.mjs'

export function breakwater(root,reg,connect){
  const {amend,lane,hall,way}=quarter(root,reg,'navarro',connect)
  const cover={...bulk,...heavy},warn={...bar,...reserve(177)}
  pocket(root,{reel:'Transfer reel · apron eleven','mooring':'Hangar winch handle',
    'nav-box':'Sealed duty file · McAllister','sworn-band':'Narrow wedding ring','west-pad':'Revised passenger list'})
  job(root,'navarro','Last fuel','The roll and the transfer reel went to different rooms.',[
    ['Get to the other side of the windbreak.',yes('nav-inside')],
    ['Find the revised passenger list in the duty room.',yes('nav-list')],
    ['Compare the roll with the transfer reel.',yes('coast-tape')]
  ],{reel:'Eleven passengers were taken off a truck. The fuel order survived.'})
  const fore=amend('gas-stop')
  fore.task('pump','Transfer pump','The belt wants to turn the other way. A distant voice calling for fuel.','Call')
  fore.task('cap','Pit cover','Runoff has taken the bottom off the ladder. A section of hose is knotted around the top rung.','Drop')
  const line=lane('berm','Navarro · The lee of the wall',{surface:'ore',main:12,half:1,cross:6,via:'west'})
  line.wall('storm',-2,8.2,'u',['long-basalt-ledge','long-basalt-ledge','long-basalt-ledge',2,'rivets','rivets','rivets'])
  line.wall('blind',7.44,13.42,'v',['braced','braced','braced'])
  line.block('post','bolt',12,16)
  line.furnish([['storm','long-wreck',4.94,10.02,cover,'Fallen service sign','The painted lettering is underneath. A windsock above the rim is hanging toward you.','Read'],
    ['drain','iron-grate',7.57,9.43,flat],['anchor','torn-tree',-.45,14.48,bar],['sand','cracked-curb',.88,14.94,low],
    ['hood','engine-cover',3.49,10.24,cover],['deck','radio-u',8.86,13.37,warn,'Fuel band','Three people keep asking each other who’s driving. The wind has the last word.','Answer'],
    ['road','rock',10.31,17.27,cover],['pit','mine-rubble-fan',5.1,16.61,low],['upright','bent-pole',1.18,9.83,shade]])
  line.finish(6.44,11.97)
  way('gas-stop',west,'berm',east,2,{require:[yes('work-navarro'),'Someone is sighting down the road. Call from the transfer pump.']})
  const pad=lane('tarmac','Navarro · Broken wing',{surface:'apron',main:11,cross:4,half:2,via:'east'})
  pad.block('booth','guard',-4,4)
  pad.wall('arch',7.56,5,'u',['rivets','plating','rivets',2,'plating','plating'])
  pad.wall('bay',7.56,5,'v',['braced','braced','braced'])
  pad.furnish([['sock','fair-flags-u',6.43,6.41,shade,'Landing streamers','The cord is looped under a sandbag. The paint on the pole is peeling from the top.'],
    ['stump','turbine-can',8.94,6.81,cover],['fuel','broken-ribbed-tank',11.18,8.43,cover],
    ['wing','two-way-centre-beam',4.7,12.84,{...cover,foot:[174,35]},'Undercarriage','A dozen new holes on each side. Someone has pushed a lunch pail into a socket.','Search'],
    ['slew','cantilever-beam',6.35,12.53,bar],['bolt','spark-coils',3.12,12.84,cover],
    ['slip','oil',4.98,12.26,flat],['fan','fan-shroud',.34,16.89,bar],
    ['lamp','yard-beacon',1.02,14.27,warn,'Clearance bell','The wire runs to the fuel rack and down into the power room.','Call']])
  for(const [id,name,role,look,u,v,w,dt,dr,inspect] of [
    ['steel-team','Salvage knight','Brotherhood','T51b',.85,9.94,'laserRifle',10,38,'He’s tied a strip of striped cloth over the dent in his shoulder plate.'],
    ['bear-team','Range corporal','NCR Rangers','Combat',8.82,11.01,'huntingRifle',6,32,'He has to tip the water out of the end of his rifle. He knows exactly how far up the stock it came.'],
    ['deck-team','Quartermaster','Holdouts','Metal',4.91,15.85,'plasmaPistol',5,28,'The old service cap is dark from soaking. His knife has cut out every embroidered letter.']
  ])pad.talk(id,name,role,look,u,v,inspect,{hp:51,faction:id,ai:'guard',...weapon(w,dt,dr,70)})
  pad.finish(10.03,13.6)
  way('berm',west,'tarmac',east,3)
  const barn=hall('hangar','Navarro · Two maintenance bays','works',0,[-3,5,15,10])
  barn.wall('divide',5.24,5.01,'v',['sockets','sockets','sockets','sockets','sockets'])
  barn.furnish([['wheel','winder-wheel',-.41,11.51,cover,'Service winch','The handle comes off on the third turn. Somebody has been running a line down the hatch.','Lift'],
    ['hull','turbine',1.11,7.84,cover],['roof','cantilever-beam',2.45,7.3,bar],
    ['motor','full-pump',9.76,7.5,cover,'Fuel pig','A painted cross on the grease cup. A white arrow points away from the stretcher station.','Inspect'],
    ['oil','oil',9.93,8.18,flat],['bell','yard-lift',7.85,8.07,bulk],
    ['lamp','blue-light',5.47,11.06,bulb()],['load','pallets',9.06,12.47,cover],
    ['wing','fan-shroud',10.71,12.9,bar]])
  barn.finish()
  way('tarmac',north,'hangar',[4.45,14,.73],2,{require:[yes('nav-pad'),'The microphone by the red lamp will carry as far as the forecourt.']})
  const reef=lane('shore','Navarro · Tidal basin',{surface:'ore',cross:3,main:12,via:'east'})
  reef.wall('rail',4.14,15,'u',['safety-u','safety-u','safety-u','safety-u'])
  reef.block('mast','spring',9,4)
  reef.furnish([['gauge','paired-pressure-gauges',3.71,16.39,desk,'Sluice timing','Inside, a tide mark on each bell. The nearer one still rings.','Adjust'],
    ['stone','rock',.04,14.17,cover],['stone-b','rock',.56,14.67,bar],['wall','mine-rubble-fan',1.87,8.71,cover],
    ['sled','wreck-cart',8.68,16.43,cover],['pole','bent-pole',5.5,7.36,bar],['lamp','blue-light',7.47,14.33,bulb()],
    ['tin','shielded-cookpot',2.15,14.15,shade,'A tide pool','Mussels in three cracked helmets. The fourth is scrubbed clean, set back at the same depth.','Inspect']])
  reef.finish(4.09,13.24)
  way('hangar',left,'shore',east,3)
  const tube=hall('culvert','Navarro · Flooded ducts','cellar',-1,[-2,5,15,10])
  tube.wall('teeth',.5,8.69,'u',['sockets-u','sockets-u','sockets-u','sockets-u'])
  tube.wall('grip',7.55,9.96,'v',['rust','rust','rust','rust'])
  tube.furnish([['siphon','still-and-coil',5.52,7.72,bar,'Siphon','There’s just enough air above the intake for one breath.','Cross'],
    ['spill','long-drain',3.11,11.05,{...flat,...cool(166,.37)}],['post','beam-stand',8.49,6.51,cover],
    ['walk','iron-grate',10.47,11.71,flat],['turn','pressure-dial-side',6.72,11.83,warn],['rust','block-heap',1.85,12.45,low]])
  tube.finish(5.7,12)
  way('gas-stop',south,'culvert',[4.51,13.91,.55],6,{require:[yes('nav-rung'),'Lift the service cover first.']})
  const motor=hall('submarine','Navarro · Hydraulic plant','clean',-1,[-2,5,14,9])
  motor.furnish([['freight','cantilever-beam',2.21,6.86,cover],['fall','beam-stand',3.02,6.97,cover],['rise','beam-stand',.27,7.87,cover],
    ['knob','orange-pressure-gauge',4.34,9.06,bar,'Dry return','The line of wet marks on the wall is dropping. The hatch swings up.','Lift'],
    ['light','blue-light',4.84,7.9,bulb()],['vessel','turbine',8.74,11.46,cover],['hose','engine-room-cables',6.04,10.89,flat]])
  motor.finish()
  way('hangar',right,'submarine',left,3)
  way('shore',south,'submarine',top,2,{require:[yes('nav-tide'),'Wait for the inshore bell.']})
  way('culvert',top,'submarine',foot,5,{require:[yes('nav-dive'),'Cross the intake.'],returning:[yes('nav-dive'),'Open the dry return.']})
  const office=hall('roster','Navarro · Duty room','clean',-2)
  office.wall('book',2.71,5.04,'v',['sockets','sockets','sockets'])
  office.furnish([['order','clean-steel-desk',6.42,7.43,bulk,'Transfer board','The cork has a shadow in the shape of a stretcher. There are two lists of riders.','Lift'],
    ['high','reel',7.93,6.02,shade],['visor','steel-chair',7.23,8.29,low],
    ['post','blue-light',1.01,7.51,bulb()],['cabinet','back-cabinet',.19,6.27,desk],
    ['gang','cracked-vinyl-seat',5.22,11.01,shade],['brief','radio-u',2.47,10.67,warn,'Service frequency','You can hear a wet glove squeaking against the key.','Call']])
  office.finish()
  way('submarine',[10.79,8.72,-.25],'roster',left)
  const locker=hall('rough-sleep','Navarro · Crew billets','works',-2,[-2,5,12,9])
  locker.wall('vent',5.36,8,'u',['tin','tin','tin'])
  for(const [i,u] of [.09,2.36,4.7].entries())locker.on('bed-'+i,'campbed',u,6.72,bar)
  locker.furnish([['kit','army-issue-strongbox',7.96,6.4,desk,'Emergency kit','Letters punched in the handle. One of the hinge pins is gold.','Check'],
    ['boot','green-locker',1.57,10.49,cover,'Patrol locker','A transfer mark and a loading number. Two sets of fingerprints on the brass.','Try'],
    ['light','red-screen',6.18,11.92,warn],['socks','lunch',4.66,7.29,low]])
  locker.finish()
  way('roster',foot,'rough-sleep',top)
  const room=hall('transfer-film','Navarro · Traffic control','clean',-2,[-3,5,15,9])
  room.furnish([['roll','reel-table',3.46,7.34,bar,'Apron camera','A strip of cloudy film. The first foot is nearly white.','Run'],
    ['lens','monitor-wheel',2.24,7.79,shade],['bulb','blue-light',.63,7.21,bulb()],
    ['box','sugar-cases',8.79,11.02,cover],['spare','blank-projection-screen',8.32,6.46,bulk],
    ['chair','steel-chair',4.19,8.13,shade],['pin','files',8.35,9.11,low,'Corrections','FUEL RETURN is typed over the first total. There’s a carbon copy of a hand.']])
  room.finish()
  way('roster',top,'transfer-film',foot,1)
}
