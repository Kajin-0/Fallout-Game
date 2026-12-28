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
    api.note(win?'A light goes on in the Pit. Keep your slip.':'Your Pit ticket is worthless now.')
  }
  if(c['pit-rig'])f['pit-closed']=true
}
function board(x,key,source,id){
  const {f,skill,stat,s,k,r,e,t,d}=x
  if(id==='booth-locker'){
    if(!t.pitLocker||!k['float-key'])return close('Four suits on hangers, all buttoned up wrong.')
    return say('The man from the camera room pulls out a tray of odds and ends. He apologizes for the scratches.',
      act('Give him the tag. Get the whole lot back.',{'pit-returned':true},null,
        {bag:{...t.pitLocker},tokens:{'float-key':-1}}),exit())
  }
  if(id==='booth-camera')return close(f['caught-dice']?'You can see the little bright weights falling in the felt. Your own trousers are on the hook.':
    'A sliver of daylight between two teeth of a gear. The girl who oils it keeps a list of the clothes that come in.')
  if(key==='frisk')return close('They leave you the boots and a small brass tag. “Through the photo room. Try your luck at lost property.”')
  if(f['pit-due'])return say('“Your house went up first.” The girl counts the bills face down.',
    once('pit-cash','Cash in.',{'pit-due':false},null,{caps:84}),exit())
  if(f['pit-closed']||e.isolated||e.dispatch)return close('Half the windows are dark. All bets closed.')
  if(id==='deadpool-reel'){
    if(!f['pit-stake'])return close('A test burst comes down the Crier from the north. Four different notes. The Stacks have the high one.')
    return say('The relay is counting down to the first dispatch. The line marked STREET can trip one of the three lower notes.',
      f['pit-stake']!=='stacks'&&(skill('science',46)||skill('repair',55))&&
        once('pit-rig','Send a false loss. Collect before the inspector comes.',{'pit-rig':true,'pit-fraud':true},null,
          {caps:84,note:'The matchbook’s a message. Bishop has your description.'}),exit())
  }
  if(f['pit-stake'])return close('You have '+districts[f['pit-stake']]+'. A light goes on when the first houses burn. No payment on a cold stove.')
  if(d['pit-boss'])return close('No one to take a bet. The lights all work.')
  const dice=k['loaded-dice']
  return say(text('“First occupied block to burn. Twenty down, eighty-four back. You tell us who dies. We’ll do the rest.”',
    'Twelve hours. No town, no action. The city pays for the Stacks only.',
    skill('gambling',45)&&'Two men have bet the Stacks, both wearing the house pin.'),
    Object.entries(districts).map(([id,label])=>act('Put $20 on '+label+'. Twelve hours.',{'pit-stake':id},null,{minutes:DAY/2,caps:-20})),
    dice&&act('Offer a side bet with your own dice. Twelve hours.',{'caught-dice':true,'pit-fraud':true,'pit-closed':true},'frisk',
      {minutes:DAY/2,issue:'float-key'}),exit())
}

function switches(x,key,source,id){
  const {f,s,stat,skill,k,d,t,low}=x
  if(id==='weighing-ticket'||id==='outcry-service'){
    if(f['house-empty'])return close('Workers sweep up ivory tickets. The pen guards haven’t come back yet.')
    return say('Two girls and a very old usher are collecting the stubs. One long ring empties the house.',
      (id==='weighing-ticket'||skill('sneak',38)||f.bout)&&act('Pull the bell. Try the hinges on the dock.',{'house-empty':true}),exit())
  }
  if(id==='floor-show-beat')return say('A waltz is stamped on the wheel. The number on the back is the count for the shift change at the gala.',
    !k['watch-chain']&&act('Wind it up. Copy the number.',{'dance-card':true},null,{issue:'watch-chain'}),exit())
  if(id==='ivory-back'){
    if(f['high-roller'])return close('The banker gives the table a little pat to settle its nerves.')
    const win=skill('gambling',45)||stat('luck',7)
    return say('“Fifteen dollars and we’ll keep you here till the next shift. After that we might have to start paying you.”',
      s.caps>=15&&once('ivory','Buy a seat. $15. Twelve hours.',{'high-roller':win?'win':'loss'},null,
        {minutes:DAY/2,caps:win?19:-15,note:win?'The banker pays you out in the doorway.':'The house takes the last white chip.'}),exit())
  }
  if(id==='soles-last')return say('The knife is on the other side of the stool.',
    !f['shoe-loose']&&skill('steal',40)&&act('Work the heel loose. Keep the shims.',{'shoe-loose':true},null,{bag:{lockpicks:1}}),exit())
  if(id==='bottles-keg')return f['round-band']?close('The last man in line is trying his best to come in on time.'):
    say('A single dollar will buy the cornet player a drink.',
      act('Tip the band a dollar.',{'round-band':true},null,{caps:-1}),exit())
  if(id==='bottles-last-cold')return say('There’s a dip in one corner. If you move the machine the last bottle will roll down.',
    !f['bottle-due']&&act('Tilt it.',{'bottle-due':true},null,{bag:{beer:1}}),exit())
}
export const betting={
  'deadpool-game':board,'deadpool-reel':board,'pit-boss':board,'booth-locker':board,'booth-camera':board,
  'weighing-ticket':switches,'outcry-service':switches,'ivory-back':switches,'soles-last':switches,
  'bottles-keg':switches,'bottles-last-cold':switches,'floor-show-beat':switches
}
