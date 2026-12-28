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
  offer(wheel,'start',opt('Stand in his grip. Rock back until his thumb has to let go.',
    claim('dw-thumb',{set:{cover:true,'dw-grip':true},standing:{watch:-3},harm:3}),
    'grip',all(samples,{skills:{unarmed:57}})))
  remember(wheel,'grip','dw-grip','He sits on his shooting hand. “You nearly broke the thumb. You can have the wheel. I’ll give the sergeant your name.” You lost a little skin.','key')
  wheel.opening[0].when=all(yes('dw-grip'),no('settled'))
  offer(controls,'ask',opt('Shoulder the drum. Spend $16, take the ward off line and hold it there until it seals. Two hours.',
    terms(controls,'ask','filter',{set:{'dw-brace':true},harm:6,minutes:120}),'brace',{stats:{strength:8}}))
  remember(controls,'brace','dw-brace','A crescent of rust on your shoulder. The same shape on the opposite wall. A man went on holding this thing long after they stopped paying him. The next cup comes up sweet.','on')
  offer(flint,'filter',opt('I know the cut the press makes. Let me help with the hand.',
    claim('dw-hand',{minutes:75,set:{'dw-hand':true},standing:{clinic:1}}),'stitch',
    all(no('dw-hand'),{skills:{firstAid:49}})))
  remember(flint,'stitch','dw-hand','“He can close it now. His father wants him back on the press by noon.” Flint picks the last burr out of the bandage. There’s still no light in the ward.','filter')
  offer(glass,'offer',opt('Put my $12 against the line of lamps. The road loses the men either way.',
    terms(glass,'offer','deal',{caps:-12,minutes:36,set:{'dw-wick':true},standing:{watch:-2,families:3,freight:2}}),
    'oil',all({caps:12},{skills:{barter:46}})))
  remember(glass,'oil','dw-wick','“I’ll put the order in now. What do you suppose the two boys who lose their posts are going to do when it gets dark?”','deal')
  offer(trace,'deal',opt('How are the lamps holding up?',claim('dw-lamps',{set:{'dw-lamps':true}}),'lamps',all(yes('dw-wick'),no('dw-lamps'))))
  trace.nodes.lamps=end('“Burn the whole night. Down to the last. Morning shift tells me the two men we let go have started charging to relight them.”')
  offer(board,'risk',opt('Post the readings at shift change. Leave the clinic a Stimpak before the drivers walk.',
    terms(board,'risk','board',{minutes:72,bag:{shot:-1},standing:{families:4,clinic:-3,freight:-3,lease:-4},set:{'dw-box':true}}),
    'drop',all({bag:{shot:1}},{not:{dead:'dw-flint'}})))
  remember(board,'drop','dw-box','The first driver reads in silence. The second man sits down. Inside an hour they are all sitting in the road. One dose will last about as long.','strike')
  remember(flint,'dose','dw-box','“Thank you. It lasted until the second baby came in.” The doctor has a pot of needles on the boil. Empty trays line the sill.','board')
  offer(latch,'strike',opt('Any way to get word to the next team?',
    claim('dw-call',{minutes:50,set:{'dw-bill':true},standing:{freight:1,families:-1}}),
    'wire',all(no('dw-bill'),{stats:{charisma:7}})))
  latch.nodes.wire=end('“Tie this to the next empty truck.” You spend nearly an hour shaking hands before someone risks a nod. They’ll load medicine on the way back. The pickets turn their signs away from you.')
}
export function glasshouse(d){
  const wheel=d['g-emergency'],valve=d['g-valve'],line=d['g-line'],key=d['g-shift']
  const trapped=all(...['g-mina','g-lip','g-vic'].map(dead=>({not:{dead}})))
  const loose=all(yes('work-gecko'),yes('g-glass'),no('g-letter'),trapped)
  offer(valve,'start',opt('Throw a loop through the broken pane. Get all three names over the line.',
    claim('g-rope',{set:{'g-rope':true},standing:{gecko:1}}),'slack',
    all(loose,no('g-rope'),{skills:{throwing:40}})))
  valve.nodes.slack=end('“Cho. Birdlip. Vic. You on the other end. Who’re you?” The line jerks tight. They can take some of the weight off the white lever. You’ll have to pull too.')
  offer(wheel,'start',
    opt('Pull with the three at the other end. Break the white lever. Give them the rope.',
      terms(wheel,'start','scram',{harm:4,set:{'g-heave':true}}),'rope',
      all(yes('g-rope'),loose,no('g-cut'))),
    opt('Dottie’s marks. Jump the leads with six small energy cells. Risk the flash. Lose the tap.',
      terms(wheel,'start','bypass',{harm:9,bag:{smallCell:-6},set:{'g-flash':true}}),'flash',
      all(yes('g-traced'),{skills:{energyWeapons:56}},{bag:{smallCell:6}})))
  wheel.nodes.rope=end('Four people pull. The handle comes off. Water boils out of the tube and the street goes black. A little map comes out of the die. Someone knocks on the call box.')
  wheel.nodes.flash=end('A white line across your eyes. Through it you make out three marks. Black glass where the tap used to be. The needle points toward Redding. The lights stay on.')
  offer(line,'start',opt('Tie the switch key into the loop. The night shift keeps it.',
    claim('g-crew',{set:{'g-crew':true,'g-leased':'paid','g-knot':true},xp:65}),
    'knot',all(trapped,yes('g-heave'),no('g-staff'))))
  line.nodes.knot=end('Each gives the knot a tug. “You see that, Vic? I can stop it. All of it.” They’ll meet you at the shift board. It’s still cold upstairs.')
  offer(key,'night',opt('Put your own name down to take the first cold hour.',
    claim('g-cold',{set:{'g-cold':true},minutes:60,standing:{gecko:1}}),'chill',
    all(no('g-cold'),yes('g-out'),{stats:{endurance:7}},trapped)))
  key.nodes.chill=end('The frost turns your lashes white. Someone sits beside you long enough to get a cigarette lit. Then they turn the light back on over the switch.')
}
function scale(d){
  const brake=d['m-brake']
  offer(brake,'start',opt('Work the short end of the brake like a quarterstaff. Snap the return spring.',
    claim('m-brake',{xp:36,standing:{modoc:-1},set:{'m-barn':'spring'}}),
    'spring',all(yes('m-barn','scales'),{skills:{meleeWeapons:49}})))
  brake.nodes.spring=end('The bins roll back down the road. Nobody’s getting weighed until somebody finds the other half of the spring. The flour debt is still there.')
}
export function workarounds(root){
  brine(root.dialogues)
  glasshouse(root.dialogues)
  scale(root.dialogues)
}
