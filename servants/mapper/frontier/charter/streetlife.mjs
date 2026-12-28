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
  if(!f.delivery)return close(id==='heel'?'“Keep the toes moving, sir. That way I know you’re not just here for the free shine.”':
    'Fresh flowers. A very old truck. The dispatch slot under the flatbed takes a four-bell ticket from Redding.')
  if(key==='safe')return close('One man counts the names in a whisper. Another one cuts you a key. “Caleb Greer. I load at the City. You’ll want the club on Second.”')
  if(key==='ramp')return say('The ramp hits the street. Caleb calls “Now!” A small man trying to run in too much coat goes down under the wreck.',
    act('Get him behind the wheel. Take a burn.',{'carried-coat':true},'safe',{issue:'lot-key',harm:3,xp:52}),
    exit('Let the loader go back for him.'))
  if(key==='press'||key==='coil')return close(text(key==='press'?'The Wrights have their press. A printer draws a bend in a drain with a dirty thumb.':
    'The transformer tears the last foot off the ramp. A lineman gives you the fall of the drain.',
    'A pen number on the side of the truck. The men went to the Shark Club.'))
  if(f['night-over'])return close(({ramp:'Bruised flowers. A crutch made of half a crutch. The man who asked for a key went up to the Shark Club.',
    coil:'A thin stream of oil runs toward the transformer yard.',press:'Stacks of new ballots in the gutter.'})[f.flatbed]||
    'A sore hand held the rail here. Four fresh grooves. A block ticket for the Shark on Second.')
  if(!f['work-reno'])return say('“Cash for shoes.” A white flash takes a heel off. Two loads on the truck and a man kicking out the tail lamp. The bank will take four days. Lose the load if you go straight there.',
    takeCase(x,low?'Stay. Four days.':'Work the delivery. Four days in Reno.','gaps'),
    exit('Take cover.'))
  const route=(label,flatbed,extra={})=>act(label,{'night-over':true,flatbed,smuggler:['press','coil'].includes(flatbed)},
    flatbed,{once:'crash',...extra})
  return say(text('A press, a transformer and a crate full of people. A man inside counts the gaps between shots. “Two, three. Two, three.”',
    d['night-bar']&&'The rear guard is down.'),route(low?'Let men out.':'Drop the ramp. Run on three.','ramp'),
    route('Run the press to East Side. The men stay aboard.','press',{issue:'pipe'}),
    route('Take the transformer to the spur. Leave the bars on.','coil',{issue:'pipe'}),
    (s.sneak||skill('sneak',46))&&route('Slip between wheels. Leave the load.','slip'),
    route('Wait it out. The next truck gets the men.','wait'),exit('Try the lights at the gym.'))
}

function second(x,key,source,id){
  const {f,low,stat,s,t}=x
  const box=id==='second-gym-board'
  if(!box)return close(f['night-over']?'“Lot fourteen? Around the side. Pens for general merchandise, pens for kitchen staff.”':
    '“You can get a lot of use out of a good suit in this town. Wear it to the bank, through the doors east of the club.”')
  if(f.bout)return close(f.bout==='beer'?'They’ve drawn a fat man on the scale. You’re doing what you can.':'The favorite is smiling with his mouth shut.')
  const fight=(label,bout,caps,more={})=>once('gym',label,{bout},null,{minutes:DAY/2,caps,...more})
  return say(text(low?'An X by the heavyweights and your tab underneath. They’re passing out towels.':
    'They’ll give you three rounds. Thirty dollars for the fall in the third. Fifty if you win. A night off the road. Twelve hours.',
    !f['night-over']&&f.delivery&&'The lighting switch is right under your hand.'),
    f.delivery&&!f['night-over']&&(f['work-reno']?
      act('Kill the street lights. Slip through.',{'night-over':true,flatbed:'dark'}):
      takeCase(x,'Start the four days. Douse the lamps. Slip through.',null,{'night-over':true,flatbed:'dark'})),
    low&&fight('Stand off scale. Take beer. Twelve hours.','beer',0,{bag:{beer:1}}),
    !low&&fight('Take the dive. Twelve hours.','dive',30,{harm:4}),
    (stat('strength',6)||x.skill('unarmed',60))&&s.caps>=10&&
      fight('Bet $10 and break the fix. Twelve hours.','double',60,{harm:8,xp:94}),
    fight(low?'Me fight. Twelve hours.':'Box clean. Twelve hours.',stat('endurance',6)?'win':'loss',stat('endurance',6)?50:0,{harm:8,xp:32}),exit())
}

function doorway(x,key,source,id){
  const {f,t,d,s,r,e,low}=x
  if(id==='reno-freight-goods')return close(f.delivery?'The north load is insured at Sierra Escrow. Cross Second, turn right for the bond exchange. Enquiries at the counter. Meals delivered by the laundry.':
    'The clerk stamps each cargo in triplicate. The north book closes after the bell test. No test, no entry.')
  if(id==='east-side-bed')return close(f.flatbed==='press'?'Two machines working. Fresh ballots for the households. Ink coming up through the heel of your boot.':
    f['night-over']?'The election date is good. They have to scrape the last lot of names off first.':'A man’s finger caught here would vote twice.')
  if(key==='read')return close('Automated receiving. A spur northwest of town. Your echo asks for a consignee.')
  if(f.dispatch)return close('The extension carries the counting at the cages. When they stop you can hear the drain under the floor.')
  return say('A panel marked SCRAP. A depot operator is trying to cancel a delivery to a place that hasn’t taken orders since the war.',
    act('Listen for the shipping address.',{dispatch:true},'read'),exit())
}

function meal(x,key,source,id){
  const {s,v,f,e,d,k,t,skill,low}=x
  if(!f.delivery)return close('An empty chair. No delivery tonight.')
  if(id==='upstairs-chime'){
    if(k.pattern)return close('High, high, low. Descend to the pantry. Use the lift under the cage.')
    return say('The rail has worn three dents in the wall. The last one is low enough to be a mistake.',
      act(low?'Tap, tap, thump.':'Try the notes. Keep the one that catches.',{chime:true},'catch',{issue:'pattern'}),exit())
  }
  const sister=!d.una&&!f['una-gone']
  if(id==='una'&&f.offer)return close(f.offer==='keys'?'“The driver asked if I could read. I asked him to read me the small print. He turned it over.”':
    f['joint-count']?'“Try the serving cage. The cook knows the lift by ear.”':'“I drove as far as the kitchen gate. There were three men behind me.”')
  if(fallen(v)){
    if(!sister)return close('The room is empty. An onion has started to sprout on the windowsill.')
    return close('Una packs the two shirts and one sock. She keeps the door open with a foot. “Shut it when you go.”')
  }
  if(key==='hook')return say('She butters the bread out to the crust. “Before I paid him.”',back('Leave her the knife.','terms'))
  if(key==='recall')return say('“I did. When I found out what a live tenant could sign for me.”',back('When was that?','hook'))
  if(key==='eleven')return say('“Did she tell you about my seat?” Una pulls one stocking straight. “She puts me in every story. There were eleven people on that truck.”',
    back('Give them a minute.','sock'))
  if(key==='sock')return say('Beatrice takes a darned sock from the stove rail. She turns it right side out on her sister’s foot. Una lets her. The other sock stays on the rail.',
    back('You could have called Fitch off.','recall'),back('Wait for the offer.','terms'))
  if(key==='decide')return close(({keys:'Una leans out over the sill. “Two keys!” The driver holds up two fingers.',
    sole:'The duplicate goes between the skirts of the lock. You’ll need her to open it.',
    route:'She has a finger on every turn in the road. One load will get through.',
    coil:'Under the wood the clip snaps shut.',
    no:'“Take the bread.”'})[f.offer]||'The plate goes back on the shelf.')
  if(f.offer)return close(f.offer==='lost'?'The shutters are up. Two men eat in silence on the steps.':
    'A wire runs down the dumbwaiter. The lift is stopped in the pantry.')
  const decide=(label,offer,details,extra)=>act(label,{offer,'met-supper':true,...details},'decide',extra)
  if(key==='terms')return say('“Open the warehouse together. Count it. Put a stranger up at the gate if it pleases you. Or let me take one truck through. I’ll have to know where.”',
    sister&&decide(low?'Two keys. Una keeps one.':'Sign for a joint inspection. Give Una the second key.','keys',
      {'joint-count':true,'second-key':'una'},{issue:'paid-count'}),
    decide('Sign. Let her keep the duplicate.','sole',{}, {issue:'paid-count'}),
    e.trial!=null&&decide('Trace the trial route for her. Risk the drivers.','route',{'protected-load':true}),
    skill('sneak',52)&&decide('Clip a listening coil under the table.','coil',{}, {issue:'clip'}),
    decide('No. Count it yourselves.','no'))
  if(!f['work-reno'])return say('She has a little stove going already. Outside, the shouting comes to a sudden end.',
    takeCase(x,'Stay for dinner. Leave the flatbed. Four days with the bank.','start'),exit())
  if(f['line-attack']&&!f['parley-paid']&&!f['beatrice-held'])return say('The service window stays barred. “Two empty hands. Fifty dollars to the kitchen.”',
    !s.hands.some(Boolean)&&act('Put $50 on the sill.',{'parley-paid':true},'start',{caps:-50}),
    decide('Let it go.','lost'),exit('Step away for now.'))
  if(key==='axle')return say('“I used a survey older than most of those men. I thought rails stayed put.”',
    back('You could have called Fitch off.','recall'))
  if(key==='reel')return say(sister?'“You held the fuel. Which truck got it?” Una waits. The stove door starts to rattle.':
    '“Mechanics could keep the trucks moving. Someone had to choose.” She cuts another onion.',back('And Fitch?','recall'))
  const lost=['fen','ivy','paz'].find(k=>['dead','missing'].includes(f['yard-'+k]))
  return say(text(f['beatrice-held']?'At the infirmary gate a supper is passed in through the bars.':f['line-attack']?'She dines behind the service grille.':
    lost?'“'+lost[0].toUpperCase()+lost.slice(1)+'. I couldn’t find a seat. Could you?”':'“May I have my stretcher back?”',
    sister?f['second-meeting']==='list'?'Una wants to know who’s measuring the mess tent.':!f['second-meeting']?'Una counts over eleven places. She stops at the third knife.':'Una is untying a sack of onions.':
      'She cuts an onion. Stops. Cuts another.'),
    sister&&back('Ask Una about the truck.','eleven'),k.axle&&back('Put the bent pin on her plate.','axle'),
    k.reel&&back('Play the reel from Navarro.','reel'),
    back('You could have called Fitch off.','recall'),back(low?'What want?':'Hear her out.','terms'),exit())
}
export const streetlife={
  heel:wheels,'reno-stalled':wheels,'night-cut':wheels,'night-weight':wheels,'night-bar':wheels,
  'reno-freight-goods':doorway,'east-side-bed':doorway,'commercial-box':doorway,
  'second-gym-board':second,'second-entry':second,
  'rent-room':meal,una:meal,'upstairs-table':meal,'upstairs-chime':meal
}
