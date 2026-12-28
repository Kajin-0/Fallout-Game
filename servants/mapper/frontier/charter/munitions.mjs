// P10. Long shot from the receiving wall, one ditch well off the axis.
// Research below the lift. TRIAGE-9 is on a separate municipal tap.
import {north,south,west} from '../districts/street.mjs'
import {flat,low,yes,no} from '../author.mjs'
import {all} from '../lines.mjs'
import {heavy,reserve,cool} from '../settlement.mjs'
import {quarter,bar,desk,shade,bulb,bulk,left,right,top,foot} from './plans.mjs'
import {pocket,job} from './counter.mjs'

export function munitions(root,reg,connect){
  const {amend,lane,hall,way}=quarter(root,reg,'depot',connect)
  const cover={...bulk,...heavy}
  const hot={...bar,...reserve(184)}
  pocket(root,{'black-box':'TRIAGE-9 · Occupied clearance test','bucket-tag':'Depot service tags',
    'sad-chits':'Eviction chits','sad-beacon':'Decoy beacon','sad-brace':'Reclamation Clamp · Right leg'})
  job(root,'depot','Eligible for discharge','The meter outside the receiving gate spikes long before the sentry guns open fire.',[
    ['Cross the yard or work your way in through the storm drain.',yes('sad-inside')],
    ['Get the receiving lift working past the inspection line.',yes('sad-lift')],
    ['Find the tape recorder with the pre-war date stamp below TRIAGE-9.',yes('sad-film')]
  ],{strip:'You recovered a pre-war test reel ordering an occupied residential block to be burned.'})

  const hold=[yes('work-depot'),'Check the entry booth desk first, or pry open the storm drain grate.']
  const apron=amend('sentry')
  apron.task('meter-pilot','Three kicks','Three heavy pressure gauges, a field radio channel, and a socket stamped L3.','Listen')
  apron.task('bunker-desk','Entry booth','An old punch clock. The last time card on the rack is signed “for the duration of the emergency.”','Inspect')
  apron.task('drain','Storm channel','The drain grate slides sideways into the curb, revealing a steel ladder rung underneath.','Lift')
  const range=lane('striae','Sierra · Gun apron',{surface:'apron',cross:4,main:11,half:2,via:'east'})
  range.block('weigh','guard',-4,4)
  range.block('cart','inverter',9,5)
  range.wall('rifle',1.6,4.14,'u',['rivets','plating',1,'rivets','plating'])
  range.wall('low',-4.33,14.5,'u',['seam-u','seam-u','seam-u'])
  range.wall('cover',7.4,16.3,'u',['safety-u','safety-u','safety-u'])
  range.furnish([['tube','long-field-gun',3.62,5.75,cover,'Remote mount','The remote gun turret sweeps a narrow arc between the concrete piers. Its operator went for coffee two centuries ago—his uniform is still draped over the chair.','Aim'],
    ['gate','floor-lock-lamp',5.16,7.42,hot,'Inspection line','An old municipal Assessor terminal is sunk chest-deep in the concrete apron. Its status lamp blinks in threes.','Signal'],
    ['line','long-field-gun',11.48,16.48,cover],['arc','red-screen',10.91,15.28,hot],
    ['eye','blue-light',2.32,5.93,bulb()],['shell','mine-rubble-fan',6.86,12.5,cover],['guard','rock',1.01,12.85,cover],
    ['ring','ground-crack',3.29,16.91,flat],['lid','iron-grate',-.21,16.07,flat,'Cable mine','Fresh scrape marks scar the rusted iron cover, and its hinge is jammed shut.','Lift'],
    ['stake','yellow-board',7.2,14.08,shade,'Posted field','A warning sign for pressure mines along the east side of the middle lane. Fresh scrapes show where the buried covers sit.','Study']])
  range.get('lid').trap={level:36,damage:6,hint:'Two artillery shells are wired back-to-back beneath the cover with a tripwire under the hinge.'}
  range.prompt('sad-front',4.06,11.81,null,all(no('sad-cross'),no('sad-warned')),2,
    {harm:4,set:{'sad-warned':true},note:'The automated turret tracks the center stripe and clips you with a burst. Stick to cover behind the bunker.'})
  range.prompt('sad-heel',8.99,13.75,null,no('sad-wire'),1,
    {harm:7,set:{'sad-spent':true},note:'A buried mine detonates just past the yellow warning sign.'})
  range.finish(4.18,16.26)
  way('sentry',north,'striae',south,5,{require:hold})

  const ditch=hall('grate','Sierra · Storm drain','cellar',-1,[-3,5,14,10])
  ditch.wall('wall',2.53,5.27,'v',['common-brick','common-brick','common-brick','common-brick','common-brick'])
  ditch.wall('turn',6.85,10.3,'v',['rust','rust','rust','rust'])
  ditch.furnish([['gate','windlass',4.26,10.58,desk,'Flood gate','The inspection line drains into this channel. A length of chain is jammed around the gate ratchet.','Clear'],
    ['drain','long-drain',5.4,7.3,flat],['chute','long-drain',5.37,10.4,flat],['coal','block-heap',8.23,12.59,bar],
    ['haul','winder-wheel',.05,6.65,bar],['red','red-screen',8.74,6.25,hot],['pipe','tapped-barrel',2.29,13.11,bar]])
  ditch.finish(.12,9.74)
  way('sentry',west,'grate',left,6,{require:[yes('sad-below'),'The storm drain grate is still latched shut.']})
  const bay=hall('scales-in','Sierra · Receiving','works',-1,[-3,5,16,10])
  bay.wall('chute',6.75,5.18,'v',['sockets','sockets','sockets','sockets'])
  bay.furnish([['take','yard-lift',9.36,10.31,bulk,'Receiving winch','One painted line leads to the storeroom, two lead to the duty office, and the third cable drops straight through the floor.','Try'],
    ['cart','pallets',2.54,7.63,cover],['parcels','bound-storage-tank',2.57,9.4,bar],
    ['spill','oil',4.88,11.53,flat],['beam','drive-light',7.66,7.07,bulb()],
    ['rail','sacks',8.43,13.13,bar],['waggon','tip-wagon',-.45,12.38,bulk],
    ['signal','signal',3.71,6.36,hot,'Receipt slot','Someone lowered a fishhook into a drop slot stamped UNCLAIMED REMAINS.','Retrieve']])
  bay.finish()
  way('striae',north,'scales-in',[5.16,14.06,.45],4,{require:[yes('sad-cross'),'The automated turret tracks you to the line. Trigger the range inspection signal first.'],
    returning:[yes('sad-cross'),'You have no inspection pass to walk back out. Leave through the storm drain or clear yourself at discharge.']})
  way('grate',right,'scales-in',left,2,{require:[yes('sad-flow'),'The flood gate is shut.'],returning:[yes('sad-flow'),'The gate is bolted on the other side.']})

  const post=hall('war-room','Sierra · Duty officer','clean',-1)
  post.wall('screen',1.07,8.49,'u',['sockets-u','sockets-u','sockets-u'])
  post.furnish([['call','colour-frequency-console',2.02,6.55,desk,'Orderly room','Every dispatch queued on the console is addressed to an officer who was never posted here.','Call'],
    ['chair','steel-chair',2.73,7.2,low],['tape','reel-table',7.87,9.93,desk],['box','back-cabinet',9.25,7.43,bulk],
    ['safe','army-strongbox',6.72,6.21,bar,'Dispatch box','A heavy strongbox marked FORECLOSURE BRANCH—one compartment for eviction papers, another for shotgun shells.','Try'],
    ['tube','alarm-post',.97,11.48,hot]])
  post.finish()
  way('scales-in',top,'war-room',foot)
  const line=hall('wrist','Sierra · Parts and issue','works',-2)
  line.furnish([['shop','tool-bench',1.87,6.95,bulk,'Bench tap','A brass calibration pad sits beside the bench vise; it matches the receiving winch controls.','Work'],
    ['rack','steel-locker-reverse',6.55,6.43,desk],['spare','gas-rack',8.45,6.29,desk],
    ['light','thin-chase-lights',4.17,9.38,{...flat,...cool()}],
    ['beacon','green-supply-case',2.15,11.1,bar,'Testing equipment','A short radio antenna sticks out through the case latch.','Open'],
    ['rest','worn-chair',3.02,7.9,shade],['iron','cantilever',6.47,10.82,bar]])
  line.finish()
  way('scales-in',right,'wrist',left)
  const blast=hall('bullet','Sierra · Diagnostic range','works',-2,[-2,5,15,8])
  blast.wall('hazard',6.57,5.21,'v',['sockets','sockets','sockets'])
  blast.wall('return-b',4.29,10,'v',['sockets','sockets','sockets'])
  blast.furnish([['lamp','red-screen',.81,7.91,hot,'Return light','The indicator chart above the lift reads: amber light for a casualty, white light for a spare part.','Set'],
    ['target','monitor-wheel',10.15,9.43,bulk,'Moving frame','Conveyor belts slowly drag a cardboard dummy straight toward a spinning circular saw.','Divert'],
    ['car','wheel-set',2.66,10.33,bar],['crack','steel-twin',9.6,6.47,bar],['torch','bent-lantern',8.02,11.66,bulb()],
    ['track','tied-track',7.91,9.38,flat],['press','tied-track',5.76,9.38,flat]])
  blast.finish()
  const listed=[yes('sad-lift'),'The lift scanner won’t budge without an authorized code. Check the instruction plate on the receiving winch.']
  way('wrist',right,'bullet',left,2,{require:listed})
  way('war-room',right,'bullet',top,3,{require:listed})

  const brain=hall('discharge','Sierra · Damaged control','clean',-3,[-1,5,12,9])
  brain.wall('isolate',2.36,5,'v',['sockets','sockets','sockets'])
  brain.furnish([['vat','sealed-quarantine-chest',6.71,6.46,bulk,'Neural relay','Seven of the relay’s eleven bulbs are dead. The last four blink out an endless loop of discharge dates.','Speak'],
    ['tap','drooping-console',5.05,8.94,desk,'Test socket','A bent wedding ring has been forced over the console’s rubber headset gasket.','Listen'],
    ['chair','steel-chair',4.46,9.83,shade],['storage','steel-locker-hatch',1.24,6.64,bar],
    ['cool','blue-light',7.69,8.1,bulb()],['door','pressure-dial-side',3.23,11.92,hot]])
  brain.finish()
  way('bullet',[11.7,10.45,.46],'discharge',foot)
  const clinic=hall('sorting','Sierra · Receiving hospital','clean',-3,[-3,5,16,9])
  clinic.wall('divide',2.34,8.24,'u',['sockets-u','sockets-u','sockets-u','sockets-u','sockets-u'])
  for(const [n,u] of [1.91,4.42,7.03].entries()){
    clinic.on('cot-'+n,'field-bed',u,6.22,bar)
    clinic.on('bowl-'+n,'lunch',u+.58,6.76,low)
  }
  clinic.furnish([['call','callbox',.54,10.68,bulb(),'Hospital call','A placard reads ADMIT FIRST, TREAT SURVIVORS. A red call plunger is wired across the intake chute.','Ring'],
    ['bell','medicine-plinth',9.15,10.45,bar,'Sterile supply','A cheap tablet press is bolted right onto the stainless operating table.','Try'],
    ['trolley','toolchest',9.45,7.14,bar]])
  clinic.finish(7.48,12.14)
  way('bullet',foot,'sorting',top)
  way('discharge',left,'sorting',[11.8,8.39,-.26])
  const saw=hall('triage','Sierra · TRIAGE-9','clean',-4)
  saw.wall('ward',5.34,5.03,'v',['sockets','sockets','sockets'])
  saw.furnish([['split','press',2.31,6.47,bulk,'Bone sorter','The upper sorting tray is stamped ECONOMICALLY VIABLE. The lower chute just has a painted flower.','Submit'],
    ['med','narrow-bed-and-pillow',3.08,7.93,desk],['bins','sugar-cases',8.19,6.47,desk],
    ['view','small-screen',7.48,9.21,hot,'Records reader','The records reader is missing its data cartridge. A painted cable line runs from it straight under the security door.','Line up'],
    ['ribs','burnt-gear',1.76,10.88,low]])
  saw.finish()
  way('sorting',[4.25,13.06,.67],'triage',top,1,{require:[yes('sad-lab'),'The door to TRIAGE-9 is sealed. Trigger the return light in the diagnostic range or ring the hospital call box.']})
  const test=hall('reprint','Sierra · Proof range','cellar',-4,[-2,5,14,9])
  test.wall('diverter',1.19,9.21,'u',['common-brick-u','common-brick-u','common-brick-u'])
  test.furnish([['screen','blank-projection-screen',7.47,6.63,cover],
    ['film','reel-table',7.02,10.06,desk,'Recorder','Stacks of film stubs from old munitions tests clutter the table. The last sealed tin is stamped RESIDENTIAL.','Thread'],
    ['saddle','worn-chair',6.47,11.32,shade],['dark','blue-light',9.38,6.96,bulb(.4)],['tin','sacks',1.34,11.39,bar]])
  test.finish(7.52,11.88)
  way('triage',right,'reprint',left,1,{require:[yes('sad-record'),'The security door to the proof range is locked. Line up the records reader in TRIAGE-9 first.']})
}
