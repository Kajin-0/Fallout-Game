// Everyday spaces for adjoining streets. Preserve the middle lane so a
// character can step off the door tile while a companion comes inside.
import {flat,low,narrow} from '../fixtures.mjs'
const chair={...low,foot:[18,10]}
const casework={foot:[43,18]}
const long={...low,foot:[59,24],slope:-.25}
const trough={...low,foot:[42,23],slope:.63}
const bin={...narrow,foot:[24,13]}
const cap={...flat,onRoof:true}
export const rooms={
  // A better standard of living, and the shifts that keep it possible.
  school:['civic','County school',6,6,[
    ['roll','old-school-desk',3.14,.93,trough],['slates','personal-shelving-side',5.35,.92,casework],
    ['books','stores-of-linens',1.04,.84,casework],['first','empty-pew-u',1.42,2.86,long],
    ['second','empty-pew-u',1.42,4.43,long],['third','empty-pew-u',4.68,2.86,long],
    ['fourth','empty-pew-u',4.68,4.43,long]]],
  baths:['civic','Heated baths',6,4,[
    ['heat','ceramic-chimney',2.5,1.62,cap],['first','bathtub',1.24,.98,long],
    ['second','bathtub',1.33,2.65,long],['clean','school-linen-shelves',3.04,.74,casework],
    ['water','shower-half-stall',5.06,.77,casework],['change','lobby',4.98,2.72,long]],{floor:'pool-side'}],
  exercise:['civic','Citizen exercise club',6,5,[
    ['bike','exerciser',.87,.97,bin],['mats','weave-mat',1.27,3.24,flat],
    ['roll','treadmill',2.66,.87,long],['scales','cross-trainer',4.92,1.14,casework],
    ['bench','nf-weight-bench',4.93,3.13,long],['drink','drinks-machine',.73,4.13,bin]]],
  laundry:['security','Uniform issue and laundry',5,5,[
    ['wet','ceramic-sinks',1.06,.75,long],['pile','stores-of-linens',3.06,.71,casework],
    ['vat','factory-shower',4.4,1.68,bin],['return','steel-locker-reverse',4.28,3.52,bin],
    ['fold','low-table',.98,2.6,long],['steam','vent-stack',1.29,1.72,cap]]],
  yardoffice:['security','Shift pay office',5,4,[
    ['machine','pay-console',.83,2.52,bin],['tally','office-desk-long-side',3.79,2.07,trough],
    ['clerk','riveter-chair',3.42,.96,chair],['safe','army-issue-strongbox',.69,.69,bin],
    ['ledger','files',2.04,.54,bin]]],
  stillroom:['vault','Antidote still',5,4,[
    ['vapour','clad-extractor',1.1,1.4,cap],['mixer','still-and-coil',1.02,1,casework],
    ['dose','medicine-plinth',4.27,.76,bin],['stock','green-supply-case',2.67,.63,bin],
    ['bench','laboratory-plinth',4.02,2.52,trough],['drain','sunburst-iron-grate',2.21,2.01,flat]]],
  shortwave:['vault','Weather desk',6,4,[
    ['receiver','colour-frequency-console',1.23,.9,casework],['dial','colour-frequency-deck',2.76,.88,casework],
    ['seat','adjustable-theatre-seat',1.56,1.89,chair],['coil','slotted-battery',5.16,.89,bin],
    ['line','call-station',5.02,2.66,bin],['mast','bent-mast',3.54,2.4,{...cap,scale:.88}]]],

  // Rural exchange and improvised services.
  surgeon:['earth','Barber and surgery',4,5,[
    ['chair','plank-barber-chair',1.11,2.01,bin],['sink','half-washstand',.72,.64,casework],
    ['irons','iron-examination-lamp',2.17,.78,bin],['tray','slat-case',3.37,1.29,bin],
    ['queue','stool-with-headrest',3.29,3.51,chair]]],
  pickles:['earth','Pickling cellar',6,4,[
    ['brine','tapped-barrel',1.02,1.03,bin],['vinegar','tapped-barrel',1.95,.84,bin],
    ['jars','fruit-and-jars',3.39,.69,casework],['stock','sugar-cases',5.12,.86,bin],
    ['work','plank-table',4.77,2.52,long],['cabbage','empty-slatted-box',.79,2.65,bin]],{floor:'mortar'}],
  saddler:['patch','Harness mender',5,5,[
    ['skin','hide',1.03,3.4,flat],['peg','work-bench',1.08,.91,long],['laces','reel-table',2.51,.63,bin],
    ['tools','tool-rack-base',4.28,.83,casework],['seat','stool',3.69,2.61,chair],
    ['harness','bridleway-marker',4.36,3.64,bin]]],
  grease:['patch','Water pump rebuild',7,5,[
    ['seal','reciprocating-pump',1.85,1.25,{...casework,slope:-.25,foot:[109,32]}],
    ['oil','oil',2.12,1.67,flat],['drive','drive',5.52,.81,casework],
    ['box','toolchest',1.17,3.34,bin],['crank','iron-coupling',4.92,2.34,bin],
    ['parts','tool-bench',5.46,3.82,long]]],
  bunkpair:['home','Rent shared by two families',6,5,[
    ['left','narrow-bed-and-pillow',1.08,1.09,long],['right','upper-bunk-with-shelf',4.89,1.04,long],
    ['line','curtain',2.97,1.2,{...narrow,scale:.86}],['cook','heater',.78,3.05,bin],
    ['eat','old-dining-desk',4.78,3.11,trough],['worn','wooden-stool',5.38,3.91,chair]]],
  wake:['home','Front room for a wake',5,5,[
    ['visitors','lounge-seat',.97,1.31,long],['host','lounge-chair',3.71,1.39,chair],
    ['salver','low-table',2.41,.84,long],['casket','upright-casket',.95,3.38,bin],
    ['pendulum','metal-grandfather-clock',4.36,3.31,bin],['runner','runner',2.69,2.91,flat]]],
  dairy:['farm','Cooling and cream room',6,5,[
    ['stove','pot-stove',.87,.81,bin],['tank','roof-drum',3.81,1.83,cap],
    ['cold','old-icebox',5.07,.88,casework],['churn','waste-stand',2.28,1.05,bin],
    ['tub','basin',1.03,3.44,bin],['rack','prep-table',4.76,3.26,long]]],
  orchard:['farm','Orchard sorting line',7,4,[
    ['picked','farm-stand',1.09,.82,casework],['bins','empty-slatted-box',1.78,2.33,bin],
    ['sort','plank-table',5.11,1.91,long],['days','stool',5.26,.96,chair],
    ['skins','potting-bed',.84,3.24,long],['stock','can-stack',6.21,2.97,bin]]],

  // The pit, the train and the last few miles on foot.
  bathhouse:['mine','Pit showers and dry room',7,4,[
    ['stove','boiler',1.06,.87,casework],['tub','factory-shower',2.45,1.01,bin],
    ['wash','shower-half-stall-left',4.3,.91,casework],
    ['clean','empty-bunk-room-racks',5.96,.77,casework],['seat','empty-pew-u',5.36,2.81,long],
    ['flue','chimney',1.58,1.61,cap]],{floor:'cement'}],
  paste:['plant','Filter slurry station',5,5,[
    ['waste','worn-waste-hopper',.94,.88,casework],['rinse','sluice-tube',1.34,2.95,casework],
    ['sink','shallow-chemical-leak',2.08,2.56,flat],['arm','stop-valve',2.47,.81,bin],
    ['meters','dial-panel',4.18,1,casework],['off','emergency-cutoff',4.2,3.78,bin]]],
  boxing:['trade','Prize fight ticket room',5,5,[
    ['board','betting-counter',1.17,2.24,long],['tablet','receipt',1.02,.89,bin],
    ['gate','coat-check-return',3.96,1.87,bin],['locker','steel-locker-hatch',2.46,.72,flat],
    ['corner','red-chair',4.51,3.52,chair],['seat','cracked-vinyl-seat',3.55,3.76,chair]]],
  parcels:['road','Change of carrier',7,4,[
    ['freight','transit-stacks',1.42,1.15,long],['goods','bundled-merchandise',3.3,.91,casework],
    ['desk','clerk-rolltop',5.86,2.13,casework],['chair','swivel-frame-only',5.82,1.05,chair],
    ['sack','empty-satchel',.87,3.13,bin],['pad','long-mat',3.42,2.64,flat]]],
  relay:['ruin','Lightning-struck relay',5,4,[
    ['mast','bent-mast',1.74,1.31,cap],['battery','broken-ribbed-tank',1.02,1,casework],
    ['radio','drooping-console',3.87,.97,casework],['pilot','burnt-gear',3.62,2.42,low],
    ['flash','scorched-ring',1.46,1.95,flat],['sleep','bedroll',.86,2.81,flat]]]
}
