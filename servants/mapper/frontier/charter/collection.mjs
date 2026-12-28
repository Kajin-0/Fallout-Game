import {choose as act,once,done,say,close,back,text,exit,alive,DAY} from './counter.mjs'
import {streetlife} from './streetlife.mjs'

// The waybill and load are physical quest chits. The advance can be
// spent, but the clinic accepts the load regardless of the resulting debt.
function spur({v,s,t,k,d,f,low},key,source,id){
  if(id==='r-spur'){
    if(!k['spur-note'])return close(k['spur-lot']?'A torn piece of red paper.':'The siding clerk wants a transformer seal from Commercial Row, Reno.')
    return say('The crate comes over on the hook. Somebody has drawn a cross on top and slapped a sheet of red paper over it.',
      once('bill-of-lading','Surrender the transformer seal.',{'spur-loaded':true},null,
        {tokens:{'spur-note':-1,'spur-lot':1}}),exit())
  }
  if(id==='sylvia'&&!v.journal.spur)return say('“My order’s on the siding at Redding. Twelve hours to dope the seals. The trip’s on you. Six cells up front and sixty toward a good time. Bring it back sealed.”',
    once('spur-pass',low?'Red box. Twelve hours.':'Take the red seal. Twelve hours.',{'spur-start':true},null,
      {quest:{id:'spur',state:'open'},issue:'spur-note',minutes:DAY/2,bag:{smallCell:6},caps:60}),exit())
  if(f['load-red']==='opened')return f['paid-cell']||id!=='sylvia'?close('The cage is empty. There’s a thank-you note from the clinic on a nail.'):
    say('“I’d like my six cells back. If the press went up too, I’ll have a separate account with your doctor.”',
      act('Pay her back.',{'paid-cell':true},null,{bag:{smallCell:-6}}),exit())
  if(f['load-red'])return close('The seal sets on the crate like varnish. The first wagon east is carrying the news to the Wrights.')
  if(!k['spur-lot'])return close(f['spur-start']?'A red check for the siding in Redding.':
    'Here they once billed the hospital by the minute. The meter has a third hand now.')
  return say(text('Something shifts in the crate. You can hear the glass ampoules knock.',f.flatbed==='ramp'&&'A debt at the clinic for the other load on the truck.'),
    !d.sylvia&&act('Keep the seal. Deliver it to the Van Graffs.',{'spur-closed':true,'load-red':'sealed'},null,
      done('spur','sealed',{xp:65,caps:40,tokens:{'spur-lot':-1}})),
    act('Break the seal. Send the medicine to the clinic.',{'spur-closed':true,'load-red':'opened'},null,
      done('spur','opened',{xp:80,tokens:{'spur-lot':-1}})),exit())
}

function booth(x,key,source,id){
  const {f,skill,d,k,s,t,low}=x
  if(id==='wright-run'&&f['wright-cart'])return say('“Is that the red from the siding on your cuff? That was the last shipment.”',
    skill('sneak',57)&&act('Lose him on the loading floor.',{'wright-noticed':'lost'}),
    act('Stand your ground.',{'wright-noticed':'marked'},null,{alarm:'wrights'}))
  if(f['vote-box'])return close(text(({public:'Two chairs at the council table. A Wright fills one. On the other, a lunch pail.',
    bishop:'The people who counted the votes turn in their brass keys. The price of a drink has gone up a penny.',
    sylvia:'The night bus makes all six stops now. A man in a new uniform takes down the names.',
    stones:'Three tubs full of stones. The men on nights sleep through the count.'})[f['vote-box']],
    f['vote-early']?'The same people hold the bank stairs.':'They’ll run the service steps in the morning.'))
  if(!f['election-off'])return id==='scorch'?say('“I ironed a hole in mine. They called my vote before I got it into the box. The second time the hole was still smoking.”',
    act(low?'Two boxes?':'Find the false bottom.',{'election-off':true},'ask'),exit()):
    close('The tin takes ballots. There’s a second slot under the lock. Try the laundry on the East Side.')
  const finish=(label,outcome,extra)=>once('election',label,{'vote-box':outcome,'vote-early':!f['clear-bank']},'counted',{xp:78,...extra})
  if(id==='east-rail-claim'||id==='scorch')return say('“One for the street and one for the bosses. Take a good look under the bottom before you walk up to the press.”',
    !f['vote-proof']&&act('Lift out the false bottom.',{'vote-proof':'tin'},'ask'),
    f['press-lost']&&finish('Take the pebbles out to the tubs. Count by daylight.','stones'),exit())
  if(!f['vote-proof'])return close('A collector with a steel key leaves the district carrying your count. The laundry keeps a second tin.')
  if(f['press-lost'])return close('The door has come down across the press. Try the laundry tubs.')
  if(!f['press-safe'])return say('A man across the street sets a match to the tassel of a mattress and shoves it up against the only door.',
    act('Pull it into the street. Take a burn.',{'press-safe':true},'box',{harm:3}),
    s.bag.wrench&&act('Open the hydrant with a wrench.',{'press-safe':true},'box'),
    act('Leave it to burn.',{'press-lost':true}))
  return say('“I’m only a runner. You can pay me for the job. You can pay all of us. Or you can let us stay to count.”',
    finish('Let the workers do the count in public.','public'),
    !d['bishop-house']&&finish('Sell the duplicate plates to Bishop.','bishop',{caps:86}),
    !d.sylvia&&finish('Let Sylvia take the count. Get the bus through.','sylvia'),exit())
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
  if(key==='hired')return close('One berth. One red seal. The rest of the camp has moved away from the fire.')
  if(id==='collector-tin')return close(d.almonds?'There is a shotgun shell in the last layer.':'“The doctor said two after every meal.”')
  if(id==='almonds')return t.brokerHire==='almonds'?close('“One of these days I’m gonna take in other people’s dirty washing for my own account.”'):
    say('“I do ordinary household collections. Shotgun is for tall houses.” He closes the tin with his thumb.',
      hire(x,'almonds','Give Sal the Broker berth. No other collector, ever.'),exit())
  if(id==='pledges-light'){
    if(!(t.bosRecognized||t.haleOutcome==='bosDuel')||!alive(s,'haldenBos'))return close('A long carrier without a voice. Four beats coming back over the ridge.')
    if(f['bos-line'])return close(t.torrenceContact?'A marked carrier. The fuel crews in the west will know the interval.':'Silence. No scout will take your call.')
    if(t.v26_counterfoil)return close('The scout band is quiet. The back channel is gone.')
    return say('The old radio tower comes in clear. Torrence picks out the traffic under the orders from Sierra Escrow. “Leave the link live and you walk alone.”',
      act('Take the codes. Promise to blow the vault uplink.',{'bos-line':true},null,{xp:40}),exit())
  }
  if(id==='pledges-glass'||!f['hale-south'])return close(f['hale-south']?'A single owner for six separate lots of armor. He’s mending socks in the back.':
    'Payments toward a new suit. Two dollars every Friday, including the Friday the man was buried.')
  if(t.brokerHire==='souvenir')return close('“North gate, if it’s still there. I was never on the apron, you hear?”')
  if(!f['corp-help'])return say('His sock is coming out too short. He looks up. “Say the next load goes up the Ridge again. Just say it loud enough for those two to hear.”',
    act(low?'Yell. “Back up hill!”':'Send the NCR detail up the Ridge. Ask for his freight code.',{'corp-help':true},'covered',
      {xp:61,...!t.v26_counterfoil&&{issue:'shaft-code'}}),exit())
  return say(t.v26_counterfoil?'“No going down again. Don’t say I didn’t give you a way in.”':
    '“Up behind the checkpoint. You run the numbers backwards.” He clips the thread with his teeth.',
    hire(x,'souvenir','Take him on the Writ. No other collector, ever.'),exit())
}

export const collection={
  'r-spur':spur,sylvia:spur,'induction-tape':spur,'east-rail-claim':booth,scorch:booth,'wrights-bed':booth,'wright-run':booth,
  'collector-tin':slips,almonds:slips,'pledges-glass':slips,'pledges-light':slips,souvenir:slips,
  'weighing-board':(x,key,src)=>streetlife['second-gym-board'](x,key,src,'second-gym-board')
}
