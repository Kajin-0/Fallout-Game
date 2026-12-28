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
  if(id==='towels-map')return close(f['lease-bunk']?'The landlady’s crossed a door in blue pencil. The key’s under the register.':
    'On the cheaper map the city ends three blocks short of the baths. You’re standing outside the municipal limits.')
  if(id==='towels-keys')return f['lease-bunk']?close('The bell rings in a room over the boiler.'):
    say('“Come and go as you like. Twenty-five for the room, includes all your friends.”',
      act('Rent the loft. $25.',{'lease-bunk':true},null,{caps:-25,issue:'laundry-pass'}),exit())
  const result=f['bad-hand']
  if(result){
    if(result==='missed')return close('His crew followed him west. The surgeon drew a face for the wanted sign. It looks just like the new one.')
    if(d.loser||result==='cold')return close('A pile of money in a towel. No one has claimed his clothes.')
    if(result==='bluff'&&(v.regions.steam?.visits||0)>f['wet-visit'])return close(id==='steam-recover'?
      'The surgeon lets you look in the locked drawer. The machine’s plug lies on the little tray next to the spoon.':
      'A widow plays standing up. The machine draws to an inside straight, pays her everything it has and deals again.')
    return close(result==='share'?'The crew has the mercenary’s towel spread on the floor. Six piles.':
      result==='bluff'?'The spoon falls still. The machine is learning to keep its mouth shut.':
      'A burn patient turns pages in a catalogue. The mercenary sits still in the light while she picks his new face.')
  }
  if(!f['wet-mark'])return say('The man in the chair has just lost a year’s pay. His men watch the cards. He watches them.',
    act(low?'Bad cards?':'Watch a hand.',{'wet-mark':true},'click'),
    exit())
  if(id==='steam-coil'){
    if(f['wet-drain'])return close('A single bright sound in the drain. Someone’s striking it from the next room.')
    return say('Every time he folds there’s a hum. A tap at the far end of the pipe starts it up.',
      act('Follow the old drain through the steam.',{'wet-drain':true},'trail'),exit())
  }
  if(id==='steam-recover'&&f['wet-drain']){
    if(f['wet-spoon'])return close('He holds the spoon up again. The mercenary scratches his right ear.')
    return say('The surgeon’s hands are pink where the skin goes over the knuckles. His face is like old oak. “I keep the spoon. He gets to leave the crew. A patient gets a new nose. He did the damage.”',
      act('Ask the patient if she knows him.',{'wet-spoon':true},'knows'),exit())
  }
  if(key==='knows')return close('“He used to come in with the man who paid him.” A fork clatters in the other room. “That sounds like him now.”')
  if(key==='trail')return close('A drawer slides shut at the surgical table. A spoon lies in the wet dressings.')
  if(!f['wet-spoon'])return close('Half a bar of music. A whirring in the drain past the steam room. His cards come down face first.')
  const end=(label,decision,extra)=>once('wet-cards',label,{'bad-hand':decision},'played',{xp:46,...extra})
  return say('“My money goes missing, they look for it. I lose it, they pat me on the back and let me go. I’ve wanted to see the sea since I could stand.”',
    end('Let him lose. Let his patient choose the new face.','loss'),
    end('Expose the spoon. Split the pot with the crew.','share',{caps:38}),
    (low||skill('gambling',38)||skill('repair',49))&&end(low?'Tell box to lie.':'Teach the machine a bluff of its own.','bluff'),exit())
}
export const baths={
  'steam-coil':tell,'steam-recover':tell,'steam-game':tell,loser:tell,'towels-map':tell,'towels-keys':tell
}
