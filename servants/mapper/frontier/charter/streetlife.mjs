import {choose as act,say,back,exit,close,earn,DAY,text,once} from './counter.mjs'
import {fallen} from './yard.mjs'

// The weights can be examined and the rooms cased before Redding. There
// is no dated northern drum or convoy during those visits.
export function takeCase(x,label='Follow the money for four days.',next='open',details={}){
  const leaveWagon=x.v.here!=='reno'&&!x.f['night-over']?{'night-over':true,flatbed:'wait'}:{}
  return act(label,null,next,earn('escrow',4*DAY,{'work-reno':true,...leaveWagon,...details}))
}

function wheels(x,key,source,id){
  const {f,d,s,t,skill,low}=x
  if(!f.delivery)return close(id==='heel'?'“Keep your toes wiggling, pal—that way I know you’re awake and not just hustling a free shine.”':
    'Fresh flowers tied to an ancient flatbed truck. The dispatch slot under the bed takes a four-bell ticket from Redding.')
  if(key==='safe')return close('One captive counts heads in a whisper while another quickly files you a spare key. “Name’s Caleb Greer—I load freight at Vault City. Find us at the Shark Club on Second.”')
  if(key==='ramp')return say('The loading ramp slams onto the pavement. Caleb shouts, “Now!” A small prisoner tangled in an oversized coat trips and goes down under the burning wreck.',
    act('Drag him behind the wheel—take a burn to save him. (3 HP)',{'carried-coat':true},'safe',{issue:'lot-key',harm:3,xp:52}),
    exit('Let Caleb go back for him.'))
  if(key==='press'||key==='coil')return close(text(key==='press'?'The Wright family gets their printing press. A grateful printer smears a hidden drain bend onto your map with an inky thumb.':
    'The heavy transformer rips the last foot off the ramp. A Van Graff lineman sketches the slope of the hot drain for you.',
    'A holding-pen number is chalked on the truck’s sideboard—the captive crew was hauled straight to the Shark Club.'))
  if(f['night-over'])return close(({ramp:'Crushed flowers and half a splintered crutch lie in the street. Caleb and the crew headed up to the Shark Club.',
    coil:'A thin ribbon of transformer oil snakes toward the Van Graff spur.',press:'Bundles of fresh election ballots lie scattered in the gutter.'})[f.flatbed]||
    'Bloody handprints grip the truck rail—four fresh gouges and a holding-pen ticket for the Shark Club on Second.')
  if(!f['work-reno'])return say('“Cash for shoes!” A bright muzzle flash blows the heel clean off a boot. Gunfire erupts around the stalled truck—two rival cargoes on the bed, and a prisoner kicking out the tail lamp from inside. Working Sierra Escrow takes four days; walk straight to the bank and you lose the truck.',
    takeCase(x,low?'Work the delivery for four days.':'Work the delivery. Spend four days in Reno.','gaps'),
    exit('Duck for cover.'))
  const route=(label,flatbed,extra={})=>act(label,{'night-over':true,flatbed,smuggler:['press','coil'].includes(flatbed)},
    flatbed,{once:'crash',...extra})
  return say(text('On the flatbed: a Wright printing press, a Van Graff transformer, and a barred crate full of captives. A voice inside times the bursts of gunfire: “Two, three. Two, three.”',
    d['night-bar']&&'The rear underwriter guard is down.'),route(low?'Drop the ramp and let them out.':'Drop the ramp and sprint on three.','ramp'),
    route('Run the press over to East Side—leave the captives aboard.','press',{issue:'pipe'}),
    route('Take the transformer to the Van Graff spur—leave the cage barred.','coil',{issue:'pipe'}),
    (s.sneak||skill('sneak',46))&&route('Slip away between the wheels and leave the cargo.','slip'),
    route('Wait it out—let the next truck haul the prisoners away.','wait'),exit('Try cutting the street lamps from the Jungle Gym.'))
}

function second(x,key,source,id){
  const {f,low,stat,s,t}=x
  const box=id==='second-gym-board'
  if(!box)return close(f['night-over']?'“Looking for Lot Fourteen? Try around the side—pens for general cargo, pens for kitchen labor.”':
    '“A sharp suit opens doors in New Reno—wear one over to Sierra Escrow east of the Shark Club.”')
  if(f.bout)return close(f.bout==='beer'?'Someone chalked a fat cartoon on the weigh-in board—you’re doing what you can.':'The house favorite grins back at you with his teeth clenched shut.')
  const fight=(label,bout,caps,more={})=>once('gym',label,{bout},null,{minutes:DAY/2,caps,...more})
  return say(text(low?'An X sits by the heavyweight line with your drink tab underneath. Cornermen are handing out towels.':
    'The promoter offers three rounds in the ring: thirty caps to take a dive in the third, fifty if you win clean, and a night off the road. Twelve hours.',
    !f['night-over']&&f.delivery&&'The circuit breaker for the street lamps sits right beneath your hand.'),
    f.delivery&&!f['night-over']&&(f['work-reno']?
      act('Kill the street lights and slip past the shootout.',{'night-over':true,flatbed:'dark'}):
      takeCase(x,'Start the four days in Reno—kill the lamps and slip past.',null,{'night-over':true,flatbed:'dark'})),
    low&&fight('Step off the scale and grab a free beer. Twelve hours.','beer',0,{bag:{beer:1}}),
    !low&&fight('Take the dive in the third round. (+$30, 12 hours)','dive',30,{harm:4}),
    (stat('strength',6)||x.skill('unarmed',60))&&s.caps>=10&&
      fight('Bet $10 on yourself and break the fix. (+$60, 12 hours)','double',60,{harm:8,xp:94}),
    fight(low?'Me fight clean. (12 hours)':'Box clean for the purse. (12 hours)',stat('endurance',6)?'win':'loss',stat('endurance',6)?50:0,{harm:8,xp:32}),exit())
}

function doorway(x,key,source,id){
  const {f,t,d,s,r,e,low}=x
  if(id==='reno-freight-goods')return close(f.delivery?'The northbound shipment is insured through Sierra Escrow—cross Second Street and turn right at the bond exchange. Counter inquiries open; meals run by the laundry.':
    'The clerk stamps every cargo sheet in triplicate. The northern ledger stays shut until the Redding yard test finishes.')
  if(id==='east-side-bed')return close(f.flatbed==='press'?'Two Wright printing presses clatter at full speed, churning out clean ballots for every household as ink seeps into the cracks of the floor.':
    f['night-over']?'The election date is locked in—printers are scraping the last batch of rigged names off the plates.':'Get a finger caught in these rollers and you’d vote twice.')
  if(key==='read')return close('An automated Depot receiving dispatch—headed for a rail spur northwest of Reno. Your line clicks, waiting for a consignee.')
  if(f.dispatch)return close('The party-line extension picks up guards counting captives in the holding pens; whenever they stop, you hear water rushing through a drain under the floor.')
  return say('A switching panel stamped SCRAP. A panicked depot clerk is trying to cancel a shipment to a base that stopped taking orders before the war.',
    act('Listen in for the shipping address.',{dispatch:true},'read'),exit())
}

function meal(x,key,source,id){
  const {s,v,f,e,d,k,t,skill,low}=x
  if(!f.delivery)return close('An empty dinner chair—nobody’s home until the Redding delivery arrives.')
  if(id==='upstairs-chime'){
    if(k.pattern)return close('High note, high note, low note—head down to the pantry and use the dumbwaiter under the serving cage.')
    return say('The dumbwaiter rail wore three dents into the plaster, the bottom one set low enough to look like a mistake.',
      act(low?'Try the notes: tap, tap, thump.':'Try the chime notes and listen for the catch.',{chime:true},'catch',{issue:'pattern'}),exit())
  }
  const sister=!d.una&&!f['una-gone']
  if(id==='una'&&f.offer)return close(f.offer==='keys'?'“The caravan driver asked if I could even read—so I asked him to read me the fine print. He handed the manifest right over.”':
    f['joint-count']?'“Check the serving cage downstairs—the cook recognizes the dumbwaiter chime by ear.”':'“I drove all the way to the kitchen gate with three hired guns tailing me.”')
  if(fallen(v)){
    if(!sister)return close('The upstairs room sits empty; a forgotten onion has begun sprouting on the windowsill.')
    return close('Una packs two spare shirts and a single sock, wedging the door open with her boot. “Pull it shut when you leave.”')
  }
  if(key==='hook')return say('Beatrice butters a slice of bread right out to the crust. “Before I ever paid Fitch a cap.”',back('Leave her the butter knife and hear her terms.','terms'))
  if(key==='recall')return say('“I did try calling him off—right when I realized what a living tenant could sign for me.”',back('When was that?','hook'))
  if(key==='eleven')return say('“Did Beatrice tell you about my seat?” Una tugs one stocking straight. “She puts me in every story she tells. There were eleven people on that Navarro truck.”',
    back('Give them a minute.','sock'))
  if(key==='sock')return say('Beatrice pulls a darned wool sock off the stove rail and turns it right-side out over her sister’s foot; Una lets her, leaving the other sock drying on the rail.',
    back('You could have called Fitch off.','recall'),back('Wait for her offer.','terms'))
  if(key==='decide')return close(({keys:'Una leans out the window and calls down, “Two keys!” The driver below holds up two fingers.',
    sole:'Beatrice slips the duplicate key into the lock skirt—you’ll need her standing beside you to open the warehouse.',
    route:'Beatrice traces every turn on your road map with a fingernail. One freight load will slip through untouched.',
    coil:'You snap the listening coil cleanly under the table leaf.',
    no:'“At least take the bread for the road.”'})[f.offer]||'She sets the untouched plate back on the shelf.')
  if(f.offer)return close(f.offer==='lost'?'The window shutters are bolted. Two gunmen eat quietly on the front steps.':
    'A signal wire drops straight down the dumbwaiter shaft—the lift sits parked in the pantry.')
  const decide=(label,offer,details,extra)=>act(label,{offer,'met-supper':true,...details},'decide',extra)
  if(key==='terms')return say('“Open the grain warehouse together and count every sack in the open—post a stranger at the gate if you like. Or let me move one quiet truck through, if you’ll show me which road is clear.”',
    sister&&decide(low?'Give Una the second key.':'Sign for a joint inspection and give Una the second key.','keys',
      {'joint-count':true,'second-key':'una'},{issue:'paid-count'}),
    decide('Sign the inspection agreement and let Beatrice keep the duplicate key.','sole',{}, {issue:'paid-count'}),
    e.trial!=null&&decide('Trace the winter trial route for her—and risk exposing the drivers.','route',{'protected-load':true}),
    skill('sneak',52)&&decide('Clip a listening coil under the table while she talks.','coil',{}, {issue:'clip'}),
    decide('Refuse. Count the grain yourselves.','no'))
  if(!f['work-reno'])return say('Beatrice already has a small cookstove humming; outside on Virgin Street, the gunfire abruptly stops.',
    takeCase(x,'Stay for dinner and abandon the flatbed. (4 days at Escrow)','start'),exit())
  if(f['line-attack']&&!f['parley-paid']&&!f['beatrice-held'])return say('The iron service grille stays bolted shut. “Show me two empty hands and put fifty caps on the sill for the kitchen.”',
    !s.hands.some(Boolean)&&act('Set $50 on the sill.',{'parley-paid':true},'start',{caps:-50}),
    decide('Drop it and walk away.','lost'),exit('Step away for now.'))
  if(key==='axle')return say('“I trusted a rail survey older than most of those men. I figured iron tracks stayed put.”',
    back('You could have called Fitch off.','recall'))
  if(key==='reel')return say(sister?'“You held up the fuel bowser—so which truck actually got it?” Una stares straight at her as the stove door starts to rattle.':
    '“Trained mechanics kept the convoy rolling—somebody had to choose.” She slices another onion.',back('What about Fitch?','recall'))
  const lost=['fen','ivy','paz'].find(k=>['dead','missing'].includes(f['yard-'+k]))
  return say(text(f['beatrice-held']?'At the infirmary gate, a tin supper tray slides quietly through the bars.':f['line-attack']?'Beatrice takes her supper safely behind the iron service grille.':
    lost?'“'+lost[0].toUpperCase()+lost.slice(1)+'—I couldn’t find them a seat on the car. Could you?”':'“Now—may I have my stretcher back?”',
    sister?f['second-meeting']==='list'?'Una wants to know who’s measuring rations in the mess tent.':!f['second-meeting']?'Una sets out eleven places at the table, pausing over the third knife.':'Una quietly unties a burlap sack of onions.':
      'Beatrice slices an onion, pauses, then starts on another.'),
    sister&&back('Ask Una about the Navarro truck.','eleven'),k.axle&&back('Set the bent wheelbarrow pin on her plate.','axle'),
    k.reel&&back('Play the transfer reel from Navarro.','reel'),
    back('You could have called Fitch off.','recall'),back(low?'What do you want?':'Hear her offer out.','terms'),exit())
}
export const streetlife={
  heel:wheels,'reno-stalled':wheels,'night-cut':wheels,'night-weight':wheels,'night-bar':wheels,
  'reno-freight-goods':doorway,'east-side-bed':doorway,'commercial-box':doorway,
  'second-gym-board':second,'second-entry':second,
  'rent-room':meal,una:meal,'upstairs-table':meal,'upstairs-chime':meal
}
