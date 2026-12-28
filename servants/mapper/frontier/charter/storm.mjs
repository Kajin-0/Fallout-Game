import {say,choose as act,back,close,text,exit,once,earn,done,DAY} from './counter.mjs'

// Wind, three parties, no presumed survivor at the filling station.
// Crossing the line gives access to the hangars, never to the tape itself.
const watch={
  'steel-team':['knight','Take the Brotherhood line. Risk fire from the Rangers.','bear-team'],
  'bear-team':['corporal','Bring in the Rangers. The holdouts will fight.','deck-team'],
  'deck-team':['supply man','Hold the fuel line with the holdouts. Risk a laser.','steel-team']
}
const safe=({e,s})=>!!e.navUntil&&s.clockMin<e.navUntil
export function storm(x,c){
  const {s,k,d,t,e,f,v,session,api}=x
  if(c['nav-contact']){
    e.navAt=s.clockMin
    e.navUntil=s.clockMin+20
    t.navarro_truce=f['nav-contact']
  }
  if(c['nav-side']){
    t.navarro_salvage=f['nav-side']
    api.karma?.(f['nav-side']==='deck-team'?-2:1)
  }
  f['nav-pad']=!!(safe(x)||f['nav-side']||Object.keys(watch).every(id=>d[id]))
  if(f['work-navarro']&&['hangar','submarine'].includes(v.here))f['nav-inside']=true
  if(c['coast-tape']){
    t.navarro_lindqvist_disk=true
    t.navarro_after_ledger=!!t.v26_counterfoil
    if(!t.v26_counterfoil){
      f['nav-code']=true
      f['freight-known']=true
      k['shaft-code']=1
    }
  }
  if(c['nav-filed'])t.apronTestimony=true
  if(c['nav-dossier'])t.nav_hale_file=f['nav-dossier']
}
function line(x,key,source,id){
  const {s,skill,d,f,t,k,e,low,v}=x
  const cover=id==='gas-stop-cap'
  if(!f['work-navarro'])return say('Whitecaps at the foot of the road. Three days of storm. They’re all asking for the last fuel load. There’s a pit cover downhill from here and a windbreak to the west.',
    act(low?'Stay three days.':'Work the pumps through the storm. Three days.',null,'take',earn('navarro',DAY*3)),exit('Get off the coast.'))
  if(cover){
    if(f['nav-rung'])return close('After the last wet rung, the duct runs in under the tank farm. It opens to the south.')
    if(f['duct-map'])return say('A blot of old coffee on the diagram. The only intake above the high water is the one he marked.',
      act('Try the fuel duct. Slide the ladder down.',{'nav-rung':true}),exit())
    return say('The cover slides back of its own accord. At the bottom the high water has cut the power.',
      act('Ease the ladder down. Try the southern drain.',{'nav-rung':true}),exit())
  }
  if(id==='berm-storm')return close('The lettering reads FRESH COFFEE WHEN THE SOCK HANGS SOUTH. Nothing this old could have lit up without some help. A light blinks over the wing.')
  if(f['nav-side'])return close('The '+watch[f['nav-side']][0]+' had the field signal. The missiles went out with the tide.')
  if(key==='sign')return close('Three answers. The shortest is a laugh. “Twenty minutes. No extra time if the truck won’t start.”')
  if(safe(x))return close('Cease fire. '+(e.navUntil-s.clockMin)+' minutes on the pumps. Take the north door behind the wing.')
  const sign=(words,how)=>once('nav-truce',words,{'nav-contact':how},'sign',{xp:73})
  const person=watch[id]
  return say(text(person?('The '+person[0]+' keeps one eye on the fuel truck. “You on relief?”'):
    'The three salvage parties are within hailing distance across the pad.',
    e.navUntil?'The ceasefire is over.':'An escort badge or scout’s code will get twenty minutes for fuel. Otherwise pick a side on the apron or try the culvert.'),
    !e.navUntil&&k['pass-ncr']&&sign('Give Castellano’s credentials. Hold fire for fuel.','ncr'),
    !e.navUntil&&t.torrenceContact&&sign('Give Torrence’s interval. Hold fire for fuel.','tower'),
    person&&!d[id]&&act(person[1],{'nav-side':id},null,!d[person[2]]?{alarm:person[2]}:{}),exit())
}
function pumps(x,key,source,id){
  const {f,k,low,s,skill,stat}=x
  if(id==='tarmac-wing')return say('Under the lid there’s a hard heel of bread. The owner has cut the whole ticket into spoons.',
    !f['nav-lunch']&&act('Take the sealed ration.',{'nav-lunch':true},null,{bag:{meatJerky:1}}),exit())
  if(id==='culvert-siphon')return f['nav-dive']?close('The hose has gone slack. You can walk the rest of the way.'):
    say('Four or five yards with your head under. If the drum on the other side rolls over, you’re going with it.',
      s.bag.rope&&act('Pay out a line. Clear the plug from the dry side.',{'nav-dive':true},null,{minutes:3,xp:55}),
      stat('endurance',7)&&act('Go down and pull it straight out.',{'nav-dive':true},null,{xp:55}),
      act('Hold on to the chain. Expect 5 HP of bruises.',{'nav-dive':true},null,{harm:5,xp:30}),exit())
  if(id==='submarine-knob')return f['nav-dive']?close('The water in the return is down to your ankles.'):
    say('The lower hatch opens on a rock sluice. The hose leads back to the road.',
      act('Open the wheel slowly. Clear the line to the filling station.',{'nav-dive':true}),exit())
  if(id==='hangar-motor')return close('STRETCHER PRIORITY. A white stamp. There are two signatures under the override, both bleached out.')
  if(id==='hangar-wheel')return say(k.mooring?'An empty pin. The chain slides through your hand.':
    'An open spanner for the pins on the mooring or on a field case of the same age.',
    !k.mooring&&act('Turn it three times. Take the handle.',{'nav-tool':true},null,{issue:'mooring'}),exit())
  if(id==='shore-tin')return say('Beside the empty helmet, shells and a twist of coarse string.',
    !f['shell-bed']&&act('Take a meal. Leave the rest on the rocks.',{'shell-bed':true},null,{heal:3,minutes:8}),exit())
  return say(f['nav-tide']?'The inshore bell is bobbing in the water.':'A sheltered passage to hydraulics at low water. There’s a lighter mark where all the rust has gone.',
    !f['nav-tide']&&act('Wait for the inshore bell. Ten minutes.',{'nav-tide':true},null,{minutes:10}),exit())
}
function roll(x,key,source,id){
  const {f,k,s,t,d,skill,low}=x
  if(id==='roster-order'){
    if(f['nav-list'])return close('A second ink, much thinner. Many of the names on the first list have an extra stroke across the middle.')
    return say('Two lists on a brass pin. A truck number on both. The second carries mechanics. You’d need a photograph to see who was left.',
      act('Take the corrected list to traffic control.',{'nav-list':true},null,{issue:'west-pad'}),exit())
  }
  if(id==='roster-brief')return close(safe(x)?'The pump comes up to speed while somebody is talking. All you hear is “There’s your twenty.”':
    'A burst of traffic. Somebody wants to know how far this truck can get on the starter motor.')
  if(id==='rough-sleep-kit'){
    if(f['nav-dossier'])return close(f['nav-dossier']==='ash'?'There’s a corner still smoldering in the box.':
      f['nav-dossier']==='held'?'The cover says LOST IN TRANSIT.':'An unsigned envelope still in its clip.')
    return say('An evacuation file in the lid. McAllister’s name by a list of effects removed from bodies. A narrow ring has fallen into the hinge.',
      act('Keep the file for leverage. Pocket the ring.',{'nav-dossier':'held'},null,{tokens:{'nav-box':1,'sworn-band':1}}),
      act('Burn the file. Keep the ring.',{'nav-dossier':'ash'},null,{issue:'sworn-band'}),exit())
  }
  if(id==='rough-sleep-boot')return say(f['nav-haul']?'A narrow groove where the barrel lay.':
    'The service latch takes a winch handle. A hand has rubbed the lot numbers off the ammunition case.',
    !f['nav-haul']&&(skill('lockpick',62)||k.mooring||f['nav-dossier'])&&
      once('nav-haul','Lift out the receiver and belt. Heavy.',{'nav-haul':true},null,{bag:{m60:1,ammo762:10}}),exit())
  if(f['coast-tape'])return close(k.reel?'The truck at the back of the picture is starting to move. You can’t hear anything from the front.':
    'Light shows through the little window. No film.')
  if(key==='eleven')return say(text('A voice counts eleven on. The driver calls for the fuel bowser. It passes without stopping. Eleven come off again. Another frame. A woman carrying one end of the stretcher on foot.',
    f['met-supper']&&!d.una?'Una. Her name is on the first list.':'The woman’s number is on the first list.',
    f['nav-list']?'The revised list says trained personnel. Two different inks on the fuel order.':
      'A number in white paint, the same length as the one on the board in the duty room.'),
    f['nav-list']&&once('nav-tape',low?'Take picture. Compare paper.':t.v26_counterfoil?
      'Set the reel beside the corrections. Keep them for testimony.':'Compare the two. Keep the disk and copy the freight number.',
      {'coast-tape':true},null,done('navarro','reel',{issue:'reel',xp:135})),exit('Wind the film back.'))
  return say('A truck backs up for a stretcher. The edge of the picture catches a fuel bowser.',
    back('Run it through the splice.','eleven'),exit())
}
export const coastal={
  ...Object.fromEntries(Object.keys(watch).map(id=>[id,line])),
  'gas-stop-pump':line,'gas-stop-cap':line,'berm-storm':line,'berm-deck':line,
  'tarmac-lamp':line,'tarmac-wing':pumps,'culvert-siphon':pumps,'submarine-knob':pumps,'hangar-wheel':pumps,
  'hangar-motor':pumps,'shore-gauge':pumps,'shore-tin':pumps,'roster-brief':roll,'roster-order':roll,
  'rough-sleep-kit':roll,'rough-sleep-boot':roll,'transfer-film-roll':roll
}
