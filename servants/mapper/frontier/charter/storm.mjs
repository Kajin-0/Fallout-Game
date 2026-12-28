import {say,choose as act,back,close,text,exit,once,earn,done,DAY} from './counter.mjs'

// Wind, three parties, no presumed survivor at the filling station.
// Crossing the line gives access to the hangars, never to the tape itself.
const watch={
  'steel-team':['knight','Back the Brotherhood knights—risk drawing fire from the NCR Rangers.','bear-team'],
  'bear-team':['corporal','Back the NCR Rangers—the holdouts will open fire.','deck-team'],
  'deck-team':['supply man','Hold the fuel line with the holdouts—risk Brotherhood laser fire.','steel-team']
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
  if(!f['work-navarro'])return say('Whitecaps hammer the rocks at the foot of the road as a three-day coastal storm blows in. Three rival salvage crews are all staring down the last fuel truck. A drainage cover sits downhill, and a concrete windbreak rises to the west.',
    act(low?'Work the storm for three days.':'Work the fuel pumps through the storm. Three days.',null,'take',earn('navarro',DAY*3)),exit('Leave the coast.'))
  if(cover){
    if(f['nav-rung'])return close('Past the last wet ladder rung, the concrete duct runs under the tank farm and opens out to the south.')
    if(f['duct-map'])return say('A coffee ring stains the wiring diagram—the only dry intake above high tide is the one he circled.',
      act('Drop the ladder into the marked fuel duct.',{'nav-rung':true}),exit())
    return say('The rusted pit cover slides open on its own; down at the bottom, floodwater has shorted the power.',
      act('Lower the ladder and try the southern storm drain.',{'nav-rung':true}),exit())
  }
  if(id==='berm-storm')return close('The faded sign reads FRESH COFFEE WHEN THE WINDSOCK HANGS SOUTH. Nothing this old lights up on its own—a fresh signal lamp blinks above the hangar wing.')
  if(f['nav-side'])return close('The '+watch[f['nav-side']][0]+' already fired the field flare. Whatever missiles stayed on the pad went out with the tide.')
  if(key==='sign')return close('Three separate radio clicks answer back; the shortest is a dry laugh. “Twenty-minute ceasefire—no extensions if your truck stalls.”')
  if(safe(x))return close('Ceasefire holds—'+(e.navUntil-s.clockMin)+' minutes left on the fuel pumps. Slip through the north hangar door behind the wing.')
  const sign=(words,how)=>once('nav-truce',words,{'nav-contact':how},'sign',{xp:73})
  const person=watch[id]
  return say(text(person?('The '+person[0]+' keeps one eye trained on the fuel truck. “You the relief crew?”'):
    'All three rival salvage parties stand within shouting distance across the tarmac.',
    e.navUntil?'The twenty-minute ceasefire has expired.':'An NCR escort badge or Brotherhood scout interval will buy twenty minutes of ceasefire for fuel. Otherwise, pick a side on the tarmac or sneak through the culvert.'),
    !e.navUntil&&k['pass-ncr']&&sign('Show Castellano’s credentials and call a ceasefire for fuel.','ncr'),
    !e.navUntil&&t.torrenceContact&&sign('Broadcast Torrence’s interval and call a ceasefire for fuel.','tower'),
    person&&!d[id]&&act(person[1],{'nav-side':id},null,!d[person[2]]?{alarm:person[2]}:{}),exit())
}
function pumps(x,key,source,id){
  const {f,k,low,s,skill,stat}=x
  if(id==='tarmac-wing')return say('Beneath the ration-box lid sits a rock-hard heel of bread; its owner carved an entire ration ticket into tiny spoons.',
    !f['nav-lunch']&&act('Pocket the sealed jerky ration.',{'nav-lunch':true},null,{bag:{meatJerky:1}}),exit())
  if(id==='culvert-siphon')return f['nav-dive']?close('The siphon hose hangs slack now; you can wade the rest of the culvert on foot.'):
    say('Four or five yards underwater with no breathing room. If the rusted drum on the other side rolls loose, it’ll drag you under with it.',
      s.bag.rope&&act('Pay out your rope and yank the plug from the dry side.',{'nav-dive':true},null,{minutes:3,xp:55}),
      stat('endurance',7)&&act('Dive straight under and wrench the plug loose.',{'nav-dive':true},null,{xp:55}),
      act('Hang onto the anchor chain and force it clear. (Expect 5 HP damage)',{'nav-dive':true},null,{harm:5,xp:30}),exit())
  if(id==='submarine-knob')return f['nav-dive']?close('Floodwater in the return pipe has dropped down to your ankles.'):
    say('The lower inspection hatch opens onto a rock sluice; the drain hose runs straight back toward the filling station.',
      act('Crack the valve wheel slowly to drain the culvert back to the gas stop.',{'nav-dive':true}),exit())
  if(id==='hangar-motor')return close('Stamped STRETCHER PRIORITY in faded white paint. Two officer signatures sit beneath the override, both bleached unreadable by salt air.')
  if(id==='hangar-wheel')return say(k.mooring?'Only an empty hitch pin left; the loose chain slides straight through your fingers.':
    'A heavy open-end spanner sized for mooring pins—or for pre-war military field cases of the same era.',
    !k.mooring&&act('Spin the spanner three turns and take the winch handle.',{'nav-tool':true},null,{issue:'mooring'}),exit())
  if(id==='shore-tin')return say('Next to the rusted combat helmet sit a pile of clamshells and a coil of coarse fishing line.',
    !f['shell-bed']&&act('Cook a quick meal and leave the rest on the rocks. (8 min)',{'shell-bed':true},null,{heal:3,minutes:8}),exit())
  return say(f['nav-tide']?'The inshore channel bell bobs clear above the surf.':'At low tide, a sheltered ledge leads straight to the hangar hydraulics—the salt-scoured steel marks the waterline.',
    !f['nav-tide']&&act('Wait ten minutes for the tide to drop below the inshore bell.',{'nav-tide':true},null,{minutes:10}),exit())
}
function roll(x,key,source,id){
  const {f,k,s,t,d,skill,low}=x
  if(id==='roster-order'){
    if(f['nav-list'])return close('A second column written in much thinner ink—dozens of names on the original roster have a fresh ink stroke drawn straight through them.')
    return say('Two evacuation rosters pinned together under the same truck number. The revised copy lists mechanics only—you’d need film footage to see who got left behind.',
      act('Take the corrected evacuation list to traffic control.',{'nav-list':true},null,{issue:'west-pad'}),exit())
  }
  if(id==='roster-brief')return close(safe(x)?'The fuel pump whines up to speed mid-transmission; all you catch over the static is, “There’s your twenty minutes.”':
    'A burst of panicked radio traffic—somebody asking how far a heavy truck can limp on its starter motor alone.')
  if(id==='rough-sleep-kit'){
    if(f['nav-dossier'])return close(f['nav-dossier']==='ash'?'Only a charred corner of the dossier still smolders inside the tin box.':
      f['nav-dossier']==='held'?'The manila folder is stamped LOST IN TRANSIT.':'An unsigned evacuation folder still clipped inside the lid.')
    return say('An evacuation dossier tucked inside the kit lid: Corporal McAllister’s signature sits beside an inventory of valuables stripped from the dead. A slender gold ring has slipped into the lid hinge.',
      act('Keep the dossier for leverage and pocket the ring.',{'nav-dossier':'held'},null,{tokens:{'nav-box':1,'sworn-band':1}}),
      act('Burn the dossier and keep the ring.',{'nav-dossier':'ash'},null,{issue:'sworn-band'}),exit())
  }
  if(id==='rough-sleep-boot')return say(f['nav-haul']?'Only a narrow oil groove marks where the machine-gun barrel rested.':
    'The service latch takes a winch handle. Someone deliberately filed the lot numbers off the ammo crate.',
    !f['nav-haul']&&(skill('lockpick',62)||k.mooring||f['nav-dossier'])&&
      once('nav-haul','Lift out the M60 receiver and ammo belt. (Heavy)',{'nav-haul':true},null,{bag:{m60:1,ammo762:10}}),exit())
  if(f['coast-tape'])return close(k.reel?'In the background of the film frame, the cargo truck begins rolling away—there’s no audio from the cab.':
    'Pale light shines through the empty projector gate—no film left.')
  if(key==='eleven')return say(text('An officer’s voice counts eleven passengers climbing aboard. The driver waves for the fuel bowser, which rolls straight past without stopping. Eleven people climb right back off. Cut to the next frame: a woman hauling one end of a stretcher on foot.',
    f['met-supper']&&!d.una?'That’s Una—her name is right there on the original roster.':'The woman’s badge number matches the original roster.',
    f['nav-list']?'The revised roster claims only trained mechanics boarded—and two different inks signed the fuel order.':
      'A white-painted hull number matches the code format on the duty-room board.'),
    f['nav-list']&&once('nav-tape',low?'Take the film and compare the lists.':t.v26_counterfoil?
      'Pair the reel with the altered rosters and keep them for testimony.':'Compare both lists, keep the disk, and copy the freight shaft code.',
      {'coast-tape':true},null,done('navarro','reel',{issue:'reel',xp:135})),exit('Rewind the film.'))
  return say('On the flickering screen, a cargo truck backs toward a stretcher while a fuel bowser rolls past the edge of the frame.',
    back('Run the film through the splice.','eleven'),exit())
}
export const coastal={
  ...Object.fromEntries(Object.keys(watch).map(id=>[id,line])),
  'gas-stop-pump':line,'gas-stop-cap':line,'berm-storm':line,'berm-deck':line,
  'tarmac-lamp':line,'tarmac-wing':pumps,'culvert-siphon':pumps,'submarine-knob':pumps,'hangar-wheel':pumps,
  'hangar-motor':pumps,'shore-gauge':pumps,'shore-tin':pumps,'roster-brief':roll,'roster-order':roll,
  'rough-sleep-kit':roll,'rough-sleep-boot':roll,'transfer-film-roll':roll
}
