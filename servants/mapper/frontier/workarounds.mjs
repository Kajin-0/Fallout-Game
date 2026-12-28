// These are extra lines in the editable project. Keep the same settlement
// accounts, political outcomes, fuel costs and clock as the original route.
import {all,yes,no,open,opt,claim,end,leave,node} from './lines.mjs'

function offer(d,key,...lines){
  d.nodes[key].choices.splice(-1,0,...lines)
}
function terms(d,key,ending,extra){
  const original=d.nodes[key].choices.find(c=>c.apply?.quest?.ending===ending)
  const bill=structuredClone(original.apply)
  return {...bill,...extra,set:{...bill.set,...extra.set}}
}
function remember(d,key,flag,text,prior){
  d.nodes[key]=node(text,...structuredClone(d.nodes[prior].choices))
  d.opening.unshift(open(yes(flag),key))
}
function brine({controls,flint,glass,trace,wheel,public:board,latch}){
  const samples=yes('split')
  offer(wheel,'start',opt('Lock into his grip and Rock back until his thumb has to let go. [Unarmed 57]',
    claim('dw-thumb',{set:{cover:true,'dw-grip':true},standing:{watch:-3},harm:3}),
    'grip',all(samples,{skills:{unarmed:57}})))
  remember(wheel,'grip','dw-grip','He clutches his shooting hand. “Damn, you nearly snapped my thumb! Take the valve wheel — I’m giving the sergeant your name.” You scraped some skin off your knuckles.','key')
  wheel.opening[0].when=all(yes('dw-grip'),no('settled'))
  offer(controls,'ask',opt('Shoulder the heavy filter drum yourself — spend $16, cut power to the clinic ward, and hold it two hours until it seals. [STR 8, -6 HP]',
    terms(controls,'ask','filter',{set:{'dw-brace':true},harm:6,minutes:120}),'brace',{stats:{strength:8}}))
  remember(controls,'brace','dw-brace','A crescent of rust stains your bruised shoulder, matching an old mark on the opposite wall — somebody else held this drum long after they stopped paying him. The next cup of town water comes up clean.','on')
  offer(flint,'filter',opt('I know how deep those press cuts run. Let me help with the worker’s hand. [First Aid 49, 75 min]',
    claim('dw-hand',{minutes:75,set:{'dw-hand':true},standing:{clinic:1}}),'stitch',
    all(no('dw-hand'),{skills:{firstAid:49}})))
  remember(flint,'stitch','dw-hand','“He can actually close his fingers now — though his father already wants him back on the press by noon.” Doc Flint plucks the last metal burr out of the bandage. There’s still no light in the ward.','filter')
  offer(glass,'offer',opt('Put up $12 toward the line of lamps so the town gets clean water — the road loses those posts either way. [Barter 46]',
    terms(glass,'offer','deal',{caps:-12,minutes:36,set:{'dw-wick':true},standing:{watch:-2,families:3,freight:2}}),
    'oil',all({caps:12},{skills:{barter:46}})))
  remember(glass,'oil','dw-wick','“I’ll put the oil order in now. Just tell me — what do you suppose the two watchmen losing their posts are going to do once it gets dark?”','deal')
  offer(trace,'deal',opt('How are the new road lamps holding up?',claim('dw-lamps',{set:{'dw-lamps':true}}),'lamps',all(yes('dw-wick'),no('dw-lamps'))))
  trace.nodes.lamps=end('“They burn clean through the night, every last one. Morning shift tells me the two watchmen we let go have started charging travelers to relight them.”')
  offer(board,'risk',opt('Post the crooked readings at shift change, and leave Doc Flint a Stimpak before the drivers walk out. [Lose Stimpak, 72 min]',
    terms(board,'risk','board',{minutes:72,bag:{shot:-1},standing:{families:4,clinic:-3,freight:-3,lease:-4},set:{'dw-box':true}}),
    'drop',all({bag:{shot:1}},{not:{dead:'dw-flint'}})))
  remember(board,'drop','dw-box','The first tanker driver reads your numbers in silence. The second sits right down in the dirt. Inside an hour the whole crew is on strike — and one Stimpak will buy the clinic about that much time.','strike')
  remember(flint,'dose','dw-box','“Thank you for that Stimpak — it kept us going until the second baby came in.” Doc Flint boils a pot of needles beside a sill lined with empty trays.','board')
  offer(latch,'strike',opt('Any way to get word to the next team to bring medicine back? [CHA 7, 50 min]',
    claim('dw-call',{minutes:50,set:{'dw-bill':true},standing:{freight:1,families:-1}}),
    'wire',all(no('dw-bill'),{stats:{charisma:7}})))
  latch.nodes.wire=end('“Tie this note to the next empty tanker.” You spend nearly an hour shaking hands until one driver risks a nod — they’ll load medicine on the way back. The pickets turn their signs away from you.')
}
export function glasshouse(d){
  const wheel=d['g-emergency'],valve=d['g-valve'],line=d['g-line'],key=d['g-shift']
  const trapped=all(...['g-mina','g-lip','g-vic'].map(dead=>({not:{dead}})))
  const loose=all(yes('work-gecko'),yes('g-glass'),no('g-letter'),trapped)
  offer(valve,'start',opt('Throw a loop of rope through the broken pane so all three trapped workers can pull. [Throwing 40]',
    claim('g-rope',{set:{'g-rope':true},standing:{gecko:1}}),'slack',
    all(loose,no('g-rope'),{skills:{throwing:40}})))
  valve.nodes.slack=end('“Cho! Birdlip! Vic! Who’s on the other end?” The rope snaps taut. With all three hauling from inside, they can take half the strain off the white scram lever — if you pull with them.')
  offer(wheel,'start',
    opt('Pull with the three workers at the other end to break the white scram lever and shut the reactor down. [-4 HP]',
      terms(wheel,'start','scram',{harm:4,set:{'g-heave':true}}),'rope',
      all(yes('g-rope'),loose,no('g-cut'))),
    opt('Use Dottie’s marks — Jump the leads with six small energy cells to bypass the vent. Risk the flash, lose Tap 01. [Energy Weapons 56, -9 HP]',
      terms(wheel,'start','bypass',{harm:9,bag:{smallCell:-6},set:{'g-flash':true}}),'flash',
      all(yes('g-traced'),{skills:{energyWeapons:56}},{bag:{smallCell:6}})))
  wheel.nodes.rope=end('All four of you heave together until the scram handle shears off. Steam vents safely out the tube and the street lights die. A stamped survey map drops from the cradle as someone knocks on the call box.')
  wheel.nodes.flash=end('A blinding white arc sears across your vision — through the afterimage you make out three survey marks. Only melted black glass remains where Tap 01 used to be, its needle pointing toward Redding. The power stays on.')
  offer(line,'start',opt('Tie the night trip-switch key into the rope loop so Mina’s crew keeps control.',
    claim('g-crew',{set:{'g-crew':true,'g-leased':'paid','g-knot':true},xp:65}),
    'knot',all(trapped,yes('g-heave'),no('g-staff'))))
  line.nodes.knot=end('Each worker tests the knot. “You see that, Vic? We can shut the whole reactor down if they cross us.” They’ll meet you at the shift board — though it’s still freezing upstairs.')
  offer(key,'night',opt('Sign your own name on the board to take the first cold hour with them. [END 7, 60 min]',
    claim('g-cold',{set:{'g-cold':true},minutes:60,standing:{gecko:1}}),'chill',
    all(no('g-cold'),yes('g-out'),{stats:{endurance:7}},trapped)))
  key.nodes.chill=end('The freezing draft coats your eyelashes white. One of the crew sits quietly beside you long enough to share a smoke, then flips the work lamp back on over the switch.')
}
function scale(d){
  const brake=d['m-brake']
  offer(brake,'start',opt('Work the short brake lever like a quarterstaff to snap the scale’s return spring. [Melee Weapons 49]',
    claim('m-brake',{xp:36,standing:{modoc:-1},set:{'m-barn':'spring'}}),
    'spring',all(yes('m-barn','scales'),{skills:{meleeWeapons:49}})))
  brake.nodes.spring=end('The scale snaps free and the grain bins roll back down the road. Nobody’s weighing cargo until they find the other half of that spring — though the farmers’ flour debt still stands.')
}
export function workarounds(root){
  brine(root.dialogues)
  glasshouse(root.dialogues)
  scale(root.dialogues)
}
