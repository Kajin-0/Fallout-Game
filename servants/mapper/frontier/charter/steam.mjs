import {choose as act,say,exit,close,back,once,text} from './counter.mjs'

// XII · The Last Bad Hand. No campaign leverage, no extra proof. The
// missing plug and the last round are simultaneous, without a solution.
export function collectionDay(x,c){
  const {f,d,v,t,s}=x
  if(f['wet-mark']&&!f['bad-hand']&&(d.loser||!['steam','towels'].includes(v.here)))
    f['bad-hand']=d.loser?'cold':'missed'
  if(c['bad-hand'])f['wet-visit']=v.regions.steam?.visits||0
  if(f['bad-hand'])t.last_bad_hand=f['bad-hand']
}
function tell({v,f,d,t,skill,low},key,source,id){
  if(id==='towels-map')return close(f['lease-bunk']?'The landlady circled an upstairs door in blue pencil and tucked the room key under the register.':
    'On the cheap Reno street map, the city border stops three blocks short of the bathhouse—you’re standing outside municipal law.')
  if(id==='towels-keys')return f['lease-bunk']?close('The brass desk bell echoes up in the loft above the boiler.'):
    say('“Come and go whenever you like. Twenty-five caps buys the upstairs loft—friends included.”',
      act('Rent the upstairs loft. ($25)',{'lease-bunk':true},null,{caps:-25,issue:'laundry-pass'}),exit())
  const result=f['bad-hand']
  if(result){
    if(result==='missed')return close('The mercenary’s crew tracked him west anyway. The back-room surgeon sketched a face for the wanted poster—looks suspiciously like his new one.')
    if(d.loser||result==='cold')return close('A neat pile of caps wrapped in a bath towel; nobody ever came back to claim his clothes.')
    if(result==='bluff'&&(v.regions.steam?.visits||0)>f['wet-visit'])return close(id==='steam-recover'?
      'The surgeon opens his locked drawer to show you—the poker machine’s rigging plug rests neatly beside the steel spoon.':
      'A widow plays five-card draw standing up. The machine deals her an inside straight, pays out every cap inside, and starts dealing again.')
    return close(result==='share'?'The mercenary’s crew has his towel spread flat on the tile floor, counting his nest egg into six even piles.':
      result==='bluff'?'The tapping spoon goes silent. For once, the rigged poker machine is learning to keep its mouth shut.':
      'A burn patient flips quietly through a face catalogue while the mercenary sits under the surgery lamp, waiting for her to pick his new face.')
  }
  if(!f['wet-mark'])return say('The retiring mercenary in the chair has just dropped a full year’s pay on the poker terminal. His own men watch the cards; he watches his men.',
    act(low?'Bad luck at cards?':'Watch him play a hand.',{'wet-mark':true},'click'),
    exit())
  if(id==='steam-coil'){
    if(f['wet-drain'])return close('A crisp metallic tap rings down the drainpipe—someone is striking it from the next room.')
    return say('Every time the mercenary folds, the poker machine hums—right after a sharp tap echoes from the far end of the boiler drain.',
      act('Follow the copper drainpipe through the steam.',{'wet-drain':true},'trail'),exit())
  }
  if(id==='steam-recover'&&f['wet-drain']){
    if(f['wet-spoon'])return close('The surgeon taps his steel spoon on the pipe again; through the doorway, the mercenary casually scratches his right ear.')
    return say('The surgeon’s knuckles are raw pink, his face weathered like old oak. “I tap the spoon, he loses clean and leaves his crew alive, and a burn patient gets a new nose. He’s the one who did the damage.”',
      act('Ask the burn patient if she recognizes him.',{'wet-spoon':true},'knows'),exit())
  }
  if(key==='knows')return close('“He used to walk in behind the boss who hired him.” A fork clatters in the steam room next door. “Sounds like him right now.”')
  if(key==='trail')return close('A metal drawer slams shut beside the surgery table, leaving a steel spoon half-buried in wet bandages.')
  if(!f['wet-spoon'])return close('Half a bar of jukebox music plays, followed by a faint whir down the drainpipe past the steam room. The mercenary lays his cards face-down.')
  const end=(label,decision,extra)=>once('wet-cards',label,{'bad-hand':decision},'played',{xp:46,...extra})
  return say('“If my stash goes missing, my crew hunts me down. If I lose it fair at cards, they pat my back and let me walk. I’ve wanted to see the ocean since I was a kid.”',
    end('Let him throw the hand and let his patient choose his new face.','loss'),
    end('Expose the rigged spoon and split his pot with the crew. (+$38)','share',{caps:38}),
    (low||skill('gambling',38)||skill('repair',49))&&end(low?'Make the card box bluff back.':'Rewire the poker machine to bluff them both.','bluff'),exit())
}
export const baths={
  'steam-coil':tell,'steam-recover':tell,'steam-game':tell,loser:tell,'towels-map':tell,'towels-keys':tell
}
