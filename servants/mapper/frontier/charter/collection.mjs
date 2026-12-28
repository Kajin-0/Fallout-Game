import {choose as act,once,done,say,close,back,text,exit,alive,DAY} from './counter.mjs'
import {streetlife} from './streetlife.mjs'

// The waybill and load are physical quest chits. The advance can be
// spent, but the clinic accepts the load regardless of the resulting debt.
function spur({v,s,t,k,d,f,low},key,source,id){
  if(id==='r-spur'){
    if(!k['spur-note'])return close(k['spur-lot']?'Only a torn scrap of red paper remains.':'The siding clerk won’t release the crate without a transformer seal from Commercial Row in New Reno.')
    return say('The crate swings across on the crane hook. Someone painted a red cross on the lid and slapped a red Van Graff seal right over it.',
      once('bill-of-lading','Surrender the transformer seal and claim the crate.',{'spur-loaded':true},null,
        {tokens:{'spur-note':-1,'spur-lot':1}}),exit())
  }
  if(id==='sylvia'&&!v.journal.spur)return say('“My shipment’s sitting on the Redding rail siding. You’ve got twelve hours to clear the seals. Travel’s on you—I’ll front you six energy cells and sixty caps toward expenses. Bring it back sealed.”',
    once('spur-pass',low?'Red crate. Twelve hours.':'Take the red seal. (12 hours)',{'spur-start':true},null,
      {quest:{id:'spur',state:'open'},issue:'spur-note',minutes:DAY/2,bag:{smallCell:6},caps:60}),exit())
  if(f['load-red']==='opened')return f['paid-cell']||id!=='sylvia'?close('The loading cage stands empty, with a thank-you note from the clinic pinned to a nail.'):
    say('“I want my six energy cells back. And if the press went up too, I’ll settle that separately with your doctor.”',
      act('Pay her back the six cells.',{'paid-cell':true},null,{bag:{smallCell:-6}}),exit())
  if(f['load-red'])return close('The red seal hardens on the crate like varnish. The first wagon east is already carrying word to the Wrights.')
  if(!k['spur-lot'])return close(f['spur-start']?'That’s Sylvia’s red claim check for the Redding rail siding.':
    'They used to bill the hospital by the minute here—the power meter has a third hand now.')
  return say(text('Something shifts inside the crate, and glass medical ampoules clink together.',f.flatbed==='ramp'&&'The clinic still owes on the other load you hauled off the truck.'),
    !d.sylvia&&act('Keep the seal intact and deliver the crate to the Van Graffs.',{'spur-closed':true,'load-red':'sealed'},null,
      done('spur','sealed',{xp:65,caps:40,tokens:{'spur-lot':-1}})),
    act('Break the seal and send the medicine to the clinic.',{'spur-closed':true,'load-red':'opened'},null,
      done('spur','opened',{xp:80,tokens:{'spur-lot':-1}})),exit())
}

function booth(x,key,source,id){
  const {f,skill,d,k,s,t,low}=x
  if(id==='wright-run'&&f['wright-cart'])return say('“Isn’t that red siding chalk on your cuff? That was supposed to be the last shipment.”',
    skill('sneak',57)&&act('Lose him on the loading floor. [Sneak]',{'wright-noticed':'lost'}),
    act('Stand your ground.',{'wright-noticed':'marked'},null,{alarm:'wrights'}))
  if(f['vote-box'])return close(text(({public:'Two seats sit at the council table—a Wright fills one, and a worker’s lunch pail claims the other.',
    bishop:'The election counters quietly turn in their brass keys, and the price of a drink climbs a penny.',
    sylvia:'The night bus hits all six stops now, with a Van Graff man in a new uniform taking down names.',
    stones:'Three laundry tubs brim with voting pebbles while the night-shift men sleep right through the count.'})[f['vote-box']],
    f['vote-early']?'The same thugs still hold the bank stairs.':'Workers will run the service steps come morning.'))
  if(!f['election-off'])return id==='scorch'?say('“I ironed a burn hole straight through my ballot, and they still called my vote before I even dropped it in the box. The second time, the hole was still smoking.”',
    act(low?'Two ballot boxes?':'Check the ballot box for a false bottom.',{'election-off':true},'ask'),exit()):
    close('This tin takes street ballots, though there’s a hidden second slot beneath the lock. Check the laundry on the East Side.')
  const finish=(label,outcome,extra)=>once('election',label,{'vote-box':outcome,'vote-early':!f['clear-bank']},'counted',{xp:78,...extra})
  if(id==='east-rail-claim'||id==='scorch')return say('“One slot for the street and a hidden one for the bosses. Check under the false bottom before you head up to the printing press.”',
    !f['vote-proof']&&act('Lift out the false bottom.',{'vote-proof':'tin'},'ask'),
    f['press-lost']&&finish('Take the voting pebbles to the laundry tubs and count by daylight.','stones'),exit())
  if(!f['vote-proof'])return close('A collector with a steel key walks off with the rigged tally. The East Side laundry keeps a second ballot tin.')
  if(f['press-lost'])return close('The iron shutter slammed down over the press—try the East Side laundry tubs instead.')
  if(!f['press-safe'])return say('A thug across the street touches a match to an old mattress and shoves it blazing against the only exit door.',
    act('Pull it back into the street. (Take 3 HP burn damage.)',{'press-safe':true},'box',{harm:3}),
    s.bag.wrench&&act('Crack the street hydrant open with your wrench.',{'press-safe':true},'box'),
    act('Leave it to burn.',{'press-lost':true}))
  return say('“Hey, I’m just a runner. Pay me off, pay the whole crew, or let the workers stick around and count the ballots themselves.”',
    finish('Let the workers count the ballots in public.','public'),
    !d['bishop-house']&&finish('Sell the duplicate ballot plates to Bishop. (+$86)','bishop',{caps:86}),
    !d.sylvia&&finish('Let Sylvia take the count to get the night bus through.','sylvia'),exit())
}

function hire(x,id,what){
  const {t,low,d,f,s}=x
  return t.brokerWrit&&!t.brokerBerthTaken&&
    (id==='almonds'||t.haleOutcome==='talked'&&alive(s,'haleEnclave')&&f['corp-help']&&
      (f['nav-dossier']==='ash'||f['nav-dossier']==='held'))&&
    act(what,{'broker-hire':id},'hired')
}
function slips(x,key,source,id){
  const {f,s,k,t,d,skill,low}=x
  if(key==='hired')return close('One Broker berth, stamped with one red seal. The rest of the camp quietly moves away from your fire.')
  if(id==='collector-tin')return close(d.almonds?'A single shotgun shell sits at the bottom of his tin.':'“Doc told me to take two after every meal.”')
  if(id==='almonds')return t.brokerHire==='almonds'?close('“One of these days I’m gonna start taking in folks’ dirty laundry on my own account.”'):
    say('“I handle ordinary household collections. The shotgun’s for the big boys.” Sal snaps the tin shut with his thumb.',
      hire(x,'almonds','Give Sal the Broker berth. (Permanent—no other collector can take it.)'),exit())
  if(id==='pledges-light'){
    if(!(t.bosRecognized||t.haleOutcome==='bosDuel')||!alive(s,'haldenBos'))return close('A steady radio carrier hums with no voice—just four rhythmic beats echoing over the ridge.')
    if(f['bos-line'])return close(t.torrenceContact?'A marked Brotherhood carrier—the fuel crews out west will recognize the interval.':'Dead silence. No Brotherhood scout is taking your call.')
    if(t.v26_counterfoil)return close('The scout frequency is quiet—the Vault back channel is gone.')
    return say('The old radio tower pulls in clean. Torrence picks out the encrypted traffic beneath Sierra Escrow’s orders: “Leave that Vault uplink live, and you walk alone.”',
      act('Take the radio codes and promise to blow the Vault uplink.',{'bos-line':true},null,{xp:40}),exit())
  }
  if(id==='pledges-glass'||!f['hale-south'])return close(f['hale-south']?'Six separate lots of armor are listed under a single owner—and he’s sitting in the back mending socks.':
    'Installment receipts toward a fresh suit of armor—two dollars paid every Friday, including the Friday the buyer was buried.')
  if(t.brokerHire==='souvenir')return close('“Meet you at the north gate, if it’s still standing. And I was never on that Navarro apron, hear me?”')
  if(!f['corp-help'])return say('McAllister’s darned sock is coming out too short. He glances up. “Tell ’em the next load’s heading back up the Ridge. Just say it loud enough for those two NCR troopers to hear.”',
    act(low?'Yell: “Back up the hill!”':'Send the NCR detail up the Ridge and ask for his freight code.',{'corp-help':true},'covered',
      {xp:61,...!t.v26_counterfoil&&{issue:'shaft-code'}}),exit())
  return say(t.v26_counterfoil?'“No going back down there now. Don’t say I didn’t give you a way in.”':
    '“Behind the checkpoint—punch the numbers in backwards.” He bites the thread clean off.',
    hire(x,'souvenir','Take McAllister on the Broker Writ. (Permanent—no other collector can take it.)'),exit())
}

export const collection={
  'r-spur':spur,sylvia:spur,'induction-tape':spur,'east-rail-claim':booth,scorch:booth,'wrights-bed':booth,'wright-run':booth,
  'collector-tin':slips,almonds:slips,'pledges-glass':slips,'pledges-light':slips,souvenir:slips,
  'weighing-board':(x,key,src)=>streetlife['second-gym-board'](x,key,src,'second-gym-board')
}
