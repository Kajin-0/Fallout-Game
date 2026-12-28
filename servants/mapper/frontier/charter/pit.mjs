import {choose as act,once,say,close,exit,back,text,DAY} from './counter.mjs'

// The rehearsal never appears on the wire. A real loss in the dispatch
// queue is final. A prevented trigger loses even if its target burns later.
const districts={housing:'Gecko',creek:'Modoc',mine:'Redding',stacks:'the Stacks'}
export function settlePool({s,f,r,t,k,e,api},c){
  if(c['pit-fraud']&&c['caught-dice']&&!t.pitLocker&&api.checkGear)t.pitLocker=api.checkGear()
  if(c['pit-returned'])delete t.pitLocker
  if(!f['pit-stake']||f['pit-closed'])return
  const pick=f['pit-stake'],first=Object.entries(r.sweeps||{}).filter(([id,u])=>districts[id]&&u.state==='lost')
    .sort((a,b)=>a[1].at-b[1].at)[0]
  if(first||e.isolated||['evacuated','defended'].includes(r.sweeps?.[pick]?.state)){
    const win=!!first&&first[0]===pick
    f['pit-closed']=true
    f['pit-due']=win
    api.note(win?'A winner’s lamp lights up in the Dead-Pool Pit. Hold onto your betting slip.':'Your Dead-Pool Pit betting ticket is worthless now.')
  }
  if(c['pit-rig'])f['pit-closed']=true
}
function board(x,key,source,id){
  const {f,skill,stat,s,k,r,e,t,d}=x
  if(id==='booth-locker'){
    if(!t.pitLocker||!k['float-key'])return close('Four confiscated suits hang on wire hangers, every one buttoned crooked.')
    return say('The camera-room clerk pulls out a tray of your confiscated gear and apologizes for the scratches.',
      act('Hand him the tag and reclaim all your gear.',{'pit-returned':true},null,
        {bag:{...t.pitLocker},tokens:{'float-key':-1}}),exit())
  }
  if(id==='booth-camera')return close(f['caught-dice']?'Through the lens you can see your weighted dice sitting in the felt—and your own trousers hanging on the rack.':
    'A sliver of daylight leaks between two camera gears. The girl who oils the shutter keeps a ledger of every confiscated outfit.')
  if(key==='frisk')return close('House guards strip your gear, leaving you your boots and a brass claim tag. “Try the photo room next door—lost property might cut you a deal.”')
  if(f['pit-due'])return say('“Your district went up in smoke first.” The girl counts out your payout face down.',
    once('pit-cash','Cash in your winning ticket. (+$84)',{'pit-due':false},null,{caps:84}),exit())
  if(f['pit-closed']||e.isolated||e.dispatch)return close('Half the district bulbs are dead. All dead-pool betting is closed.')
  if(id==='deadpool-reel'){
    if(!f['pit-stake'])return close('A test signal clicks down the Crier wire from the north—four distinct tones, with the Stacks humming on the highest frequency.')
    return say('The telegraph relay is armed for the first burn dispatch. The auxiliary line marked STREET can spoof one of the three lower town signals.',
      f['pit-stake']!=='stacks'&&(skill('science',46)||skill('repair',55))&&
        once('pit-rig','Send a fake burn notice and collect before the inspector arrives. (+$84)',{'pit-rig':true,'pit-fraud':true},null,
          {caps:84,note:'The matchbook he slips you is a warning—Bishop’s men have your description.'}),exit())
  }
  if(f['pit-stake'])return close('Your $20 is riding on '+districts[f['pit-stake']]+'. The pit pays out only when the first district burns—no refund on a cold stove.')
  if(d['pit-boss'])return close('With the pit boss dead, nobody’s taking bets—though the district bulbs still glow.')
  const dice=k['loaded-dice']
  return say(text('“Bet on which occupied district burns first—twenty caps down, eighty-four back. You pick who dies; the powers up north do the rest.”',
    'Bets close in twelve hours. If no town burns, the house keeps the pot—and the city only pays out on the Stacks.',
    skill('gambling',45)&&'You notice two men wearing Bishop’s house pin have already backed the Stacks.'),
    Object.entries(districts).map(([id,label])=>act('Bet $20 that '+label+' burns first. (12 hours)',{'pit-stake':id},null,{minutes:DAY/2,caps:-20})),
    dice&&act('Hustle a side bet using your loaded dice. (12 hours)',{'caught-dice':true,'pit-fraud':true,'pit-closed':true},'frisk',
      {minutes:DAY/2,issue:'float-key'}),exit())
}

function switches(x,key,source,id){
  const {f,s,stat,skill,k,d,t,low}=x
  if(id==='weighing-ticket'||id==='outcry-service'){
    if(f['house-empty'])return close('Workers are sweeping up ivory arena tickets. The loading-dock guards still haven’t returned to their posts.')
    return say('Two ushers and an old ticket-taker are collecting stubs. One long pull on the bell will empty the gym straight past the loading pens.',
      (id==='weighing-ticket'||skill('sneak',38)||f.bout)&&act('Pull the bell to clear the arena, then try the dock hinges.',{'house-empty':true}),exit())
  }
  if(id==='floor-show-beat')return say('A waltz title is stamped on the brass flywheel. Scratched on the back is the exact shift-change count for Bishop’s gala.',
    !k['watch-chain']&&act('Wind the flywheel and copy down the shift-change number.',{'dance-card':true},null,{issue:'watch-chain'}),exit())
  if(id==='ivory-back'){
    if(f['high-roller'])return close('The house banker gives the felt table a gentle pat, waiting for the next mark.')
    const win=skill('gambling',45)||stat('luck',7)
    return say('“Fifteen caps buys your seat till the next shift change—stay past that and we might actually have to start paying you.”',
      s.caps>=15&&once('ivory','Buy a seat at the table. ($15, 12 hours)',{'high-roller':win?'win':'loss'},null,
        {minutes:DAY/2,caps:win?19:-15,note:win?'The banker slips your winnings into your hand by the door.':'The house sweeps up your last white chip.'}),exit())
  }
  if(id==='soles-last')return say('A cobbler’s prying knife sits just on the other side of the stool.',
    !f['shoe-loose']&&skill('steal',40)&&act('Pry the brass heel shims loose—they’ll make decent lockpicks.',{'shoe-loose':true},null,{bag:{lockpicks:1}}),exit())
  if(id==='bottles-keg')return f['round-band']?close('The cornet player nods thanks and tries his best to stay on beat.'):
    say('One cap buys the cornet player a drink.',
      act('Tip the band $1.',{'round-band':true},null,{caps:-1}),exit())
  if(id==='bottles-last-cold')return say('The cooler floor slopes toward one corner—tip the machine and the last cold beer will roll right out.',
    !f['bottle-due']&&act('Tilt the cooler for the loose beer.',{'bottle-due':true},null,{bag:{beer:1}}),exit())
}
export const betting={
  'deadpool-game':board,'deadpool-reel':board,'pit-boss':board,'booth-locker':board,'booth-camera':board,
  'weighing-ticket':switches,'outcry-service':switches,'ivory-back':switches,'soles-last':switches,
  'bottles-keg':switches,'bottles-last-cold':switches,'floor-show-beat':switches
}
