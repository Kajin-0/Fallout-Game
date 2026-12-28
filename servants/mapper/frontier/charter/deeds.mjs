import {choose as act,once,say,back,exit,close,text,done} from './counter.mjs'
import {sync,endLien,outage,announce} from '../almanac.mjs'
import {bankKey,signature} from './signatures.mjs'
import {fallen} from './yard.mjs'
import {redeemInspection} from '../continuity.mjs'

// The case remains on the clock while the player decides what it is worth.
// Preview a pair, then commit it as a single field transaction. No interval
// between the pulls to launder a lien, a second command key or a lost page.
export const cams={
  page:['Master drive','Original exemption punch and transfer record.'],
  blow:['Blow the uplink','Kill a relay. Four days at most. No link, command or later surrender.'],
  link:['Link the towns','Three service addresses under one name. No command, demolition or cession.'],
  sign:['Co-sign','Guild command key. No link, sabotage or surrender.'],
  cede:['Surrender to the hold','No name, oath or command. Shadow alone. Secure the breaker at home.'],
  jam:['Stuff the chute','Open vents. Kill the relay. Shred the original even if you took it.']
}
const signatory=x=>!fallen(x.v)&&!x.f['beatrice-held']&&!x.f['beatrice-fled']?'Lindqvist':
  !x.d.voss&&!x.f['voss-gone']?bankKey:null
export const choices=x=>{
  const {e,f,k,low,r,s}=x
  const valid=['page','blow','link']
  if(signatory(x))valid.push('sign')
  if(!f['pod-dead']&&!e.lienEnded&&!e.dispatch&&!e.hold&&!e.isolated&&s.clockMin<r.filed+1440*r.deadline)valid.push('cede')
  if(low&&k['wash-slip'])valid.push('jam')
  return valid
}
export function pair(a,b){
  if(!Object.hasOwn(cams,a)||!Object.hasOwn(cams,b)||a===b)return false
  return a==='page'||b==='page'||a==='cede'&&['blow','jam'].includes(b)
}
function preview(x,a,b){
  const {e,r}=x
  const set=[a,b]
  if(set.includes('jam')&&set.includes('page'))return 'The feed takes the page. The original and the transfer record will be shredded.'
  if(set.includes('cede'))return 'Irreversible. Keep the pod alive. The only settlement left is Shadow. No delay credit.'
  if(set.includes('sign'))return 'A second key with '+signature(signatory(x))+'. '+(e.dispatch?'Too late to withdraw the filing.':'The filing stays open until both keys turn at home.')
  if(set.includes('link'))return 'The three towns hear each other. No replacement tenant. Command will be refused.'
  return (e.dispatch||e.hold?0:Math.min(4,12+r.base-r.deadline))+' more days. One less relay. The depot clocks still run.'
}
export function pull(x,a,b){
  const valid=choices(x),set=[a,b]
  if(x.f['cam-a']||!x.f.purging||!pair(a,b)||!set.every(k=>valid.includes(k)))return null
  const has=k=>set.includes(k)
  const page=has('page')&&!has('jam')
  const until=has('jam')||has('sign')
  return once('v-pulled','Turn both cams. Release the drum.',{
    'cam-a':a,'cam-b':b,page,'v-link':has('link'),'v-sign':has('sign')?signatory(x):false,
    'v-cede':has('cede'),'v-destroy':has('blow')||has('jam'),'v-jam':has('jam'),
    ...until&&{purging:false,'v-safe':true}
  },'out',{xp:180,...page&&{issue:'folio'},...has('jam')&&{tokens:{'wash-slip':-1}}})
}
const air=f=>'AIR    '+Math.ceil((f.air||0)/100)+' s'
function spindle(x,key){
  const {f,k}=x
  if(!f['v-read'])return close('The drum has no case number. Release the light table.')
  if(f['cam-a']||f['return-die']||key==='out')return close(text('The cylinder rolls back into your hand.',
    f['v-safe']?'The needle has stopped falling. Strap in at the sled.':air(f)+' · Pull the big red handle in the refuge, or make for the rescue sled.'))
  if(!f.purging)return close('Both stops have dropped out. The drum is idle.')
  const list=choices(x)
  const [,a,b]=key.split('-')
  if(key.startsWith('turn-')){
    const c=pull(x,a,b)
    return say(text(cams[a][0]+'   /   '+cams[b][0],preview(x,a,b)),c,back('Reset both stops.'),exit('Check air.'))
  }
  if(key.startsWith('pick-'))return say(cams[a][0]+'   ·   '+cams[a][1],
    list.filter(b=>pair(a,b)).map(b=>back(cams[b][0],'turn-'+a+'-'+b)),back('Let go of the cam.'))
  if(key==='interlocks')return say('Link or command needs the master drive. Either shuts out the other, sabotage and cession. A surrender has to go ahead of any damage. Laundry shreds paper.',
    back('Set the first stop.','first'),exit('Leave the drum.'))
  if(key==='first')return say('Two stops. Neither bites until the lever goes all the way down.',
    list.map(a=>back(cams[a][0],'pick-'+a)),exit('Step away.'))
  return say(air(f)+'    TWO STOPS\nTake the page first to keep the most options. A frozen account takes your place forever.'+
    (k['wash-slip']&&x.low?' Paper jams the sorter.':''),
    back('Test the interlocks.','interlocks'),exit('Try to reach shelter first.'))
}

function medical(x,key,source,id){
  const {s,f,api,low,skill,k}=x
  if(f['pod-dead'])return close('The glass is clear. The little triangle of hair is still there. The envelope with the mitten has been sealed.')
  if(key==='care')return close('The fluid in the tube goes clear. A litter needs a second pair of hands. And, if you tie the claim to her, nobody moves the litter until the depots are cold.')
  if(key==='kill')return say('The trace will stop. The bank will know. The second clearance can go out with the first. You can use the cell to run the air pump.',
    once('pod-loss','Pull the plug. Take the cell.',{'pod-dead':true,'pod-fit':false},'cold',{issue:'air-cell'}),
    exit('Leave it in.'))
  if(!f['pod-seen']&&key!=='read')return say('TENANT 04    MAREN HOLT\nKLAMATH    2269\nSUSPENDED / IN-ESCROW LEGACY HOLDOVER\n$0.00',
    act(low?'Warm hand.':'Warm the mitten between your palms. Try to put it back.',{'pod-seen':true},'read'),exit())
  if(key==='read')return say('No response. A little triangle of hair is growing back where somebody shaved her head.',
    back('Is that my line?','account'),exit('Take your hands away.'))
  if(key==='account')return say('No. They can’t collect a cent or discharge the patient. While she’s here, one extra day between the first two clearance orders. You can surrender into this account at the work drum.',
    act('Look at the separate pump.',{'pod-terms':true},'start'),exit())
  if(f['v-cede']||f['return-die'])return close('The supply is independent of the main rooms. The meter is moving. This is not an endless supply.')
  return say(f['pod-fit']?'The glass is warm. The litter is folded at the end of the row.':'The coolant is going cloudy. The line twitches once a second.',
    !f['pod-terms']&&back('Does my name go on this line?','account'),
    !f['pod-fit']&&(skill('repair',48)||s.bag.wrench)&&act('Flush the pump. Steady the pressure.',{'pod-fit':true},'care',{xp:62}),
    !f['pod-fit']&&(skill('doctor',44)||skill('firstAid',50))&&act('Stabilize her for removal. [Medicine]',{'pod-fit':true},'care',{xp:62}),
    f['pod-fit']&&!f.litter&&(x.here||f['shark-gate']||f['joint-count'])&&act('Arrange a staffed litter after shutdown.',{litter:true},null,{note:'Litter standing by. She stays on the line until you isolate the depots.'}),
    back('Trace the line to the plug.','kill'),exit('Keep the pump going.'))
}

function table(x,key){
  const {k,t,f,low}=x
  if(f['v-read'])return close(f.purging?air(f)+'    Find the work drum past the white edge.':'The motor has run down.')
  if(key==='water')return say('GECKO    POSEIDON REACTOR CORE    EXEMPT\nA turn of the wheel and Mina’s kitchen lights up.',
    back('Hold the wheel against the stop.','homes'))
  if(key==='homes')return say('RESIDENTIAL QUARTERS    NOT EXEMPT\nThe next rectangle fits the loading step on Ruthie’s barn.',
    back(low?'Corn?':'Turn again.','seed'))
  if(key==='seed')return say('SEED RESERVE    EXEMPT\nCREEK HOMESTEADS    NOT EXEMPT\nVault City Proper. The Inner Wall and Vault 8 stay white.',
    back('Find the laundry yard.','home'))
  if(key==='home')return say('The needle passes a bedroom wall. Follows it. Turns. Cuts through a second bed. It goes back once more to count them.',
    back('Keep your hand on the wheel.','quiet'))
  if(key==='quiet')return say('VAULT CITY    STACKS    NOT EXEMPT\n\nThe motor runs down.',
    back('Wait until it stops pulling.','signed'),exit('Step away without releasing the table.'))
  if(key==='signed')return say('A boundary around the Outer Courtyard and Stacks. Halvorsen signed the buffer. A heating cut. The Guild’s flame punch went in later. Above your strip is Calloway’s. Struck through.',
    back(t.ardenVaultLogRead?'Show me the refusals.':low?'Who pick me?':'Who gave you my name?','two'))
  if(key==='two')return say('The second candidate pulls his hand away. Your own hand, next. An empty rectangle where your assent should be.',
    act('Release the table. Start the air test.',{'v-read':true,purging:true,air:(f['air-rated']||180)*100},null,{xp:96,note:'Air falling. The work drum is east, the refuge down the steps. Two pulls, then the sled.'}),
    exit('Hold it a little longer.'))
  return say(k.tracing?'You lay the bank tracing on the glass. The wheel turns under your wrist.':
    'The whole district is on the rollers. Turn the parcel drum by hand to find your street.',
    back(k.tracing?'Ease the tracing over the light.':'Turn it until the edge meets the pin.','water'),exit('Let go.'))
}
function orders(x,key,source,id){
  const {f,t,k,e,s,v,low}=x
  if(!f['v-read'])return close('A little arc across the terminals. The table is still in use.')
  if(f['wire-off'])return close('No one on the line.')
  const who=signatory(x)
  if(!who)return close('No answer. The trespass circuit is independent.')
  const keyDeal=f['second-key']||f['joint-count']
  if(key==='cut')return close('The line goes dead. The air needle doesn’t stop.')
  if(key==='less')return close(f['driver-lost']?'The voice agrees to the offer. There goes your second driver.':
    '“All our families or none. We’ll keep the keys.”')
  return say(text(air(f),who===bankKey?'“Haskell, Sierra Escrow. I’m calling in your account.”':
    keyDeal?'“Who did you give the other key to?”':'“You could have had a salary. I’m offering you an interest in the business.”'),
    who!==bankKey&&keyDeal&&!f['key-told']&&act('Name the driver. Let her make an offer.',
      {'key-told':true,'driver-lost':!!f['forced-driver']},'less'),
    act('Cut the line.',{'wire-off':true},'cut'),exit('Put it down.'))
}
function refuge(x,key,source,id){
  const {k,f,low,skill,stat,v}=x
  if(!f['v-read'])return close('The return circuit lights when the table lets go.')
  if(f.ejected)return close('A broad dent in the metal where the door sprang open.')
  if(id==='sled-rack'){
    if(f.strapped)return close('The sled points up the grade toward the recorder.')
    return say(f['cam-a']?'Clip the cylinder in the return slot. The work drum will not turn again.':
      'Leave without making an entry on the drum? The recorder will punch your case but the work will be lost.',
      act('Fasten the straps. Commit the return.',{strapped:true,purging:false,'v-safe':true}),
      exit('Keep the catch open.'))
  }
  if(id==='roll-air'){
    if(f['v-billed'])return close('The two guards are explaining compound interest to a machine.')
    if(key==='sum')return say('Eleven masks. Each has been here five calendar years. How many years of air do they owe?',
      act('Fifty-five.',{'v-billed':true},'done',{xp:70}),
      act('Five.',{'missed-audit':true},'wrong'),exit('Count again.'))
    if(key==='wrong')return close('Five years of air for eleven men. The account won’t close.')
    if(key==='done')return close('The audit switches to the intruders. A gun turns with it. The door of the refuge pops.')
    return say(air(f)+'    A pointer asks who used the air.',
      f['mask-reel']&&back('Charge the men in masks.','sum'),
      skill('science',72)&&act('Audit the eleven intruders. [Science]',{'v-billed':true},'done',{xp:70}),
      exit('Leave it running.'))
  }
  if(f.refuge)return close('Pressure steady. The handle stays down.')
  const finish=label=>act(label,{refuge:true,purging:false,'v-safe':true},'safe')
  return say(text(air(f),'The reserve is behind the red handle. It goes back as soon as you let go. The drum can’t be turned again once the valve holds.'),
    k['air-cell']&&finish('Plug in the emergency cell. Hold it down.'),
    (f['v-billed']||f.strokes)&&finish('Give it a last pull. Shut the air lock.'),
    !f.strokes&&act('Pump the red handle hard.',{strokes:true},'turn'),exit('Return to the work drum.'))
}
export function receipt({f,k,t}){
  if(f['return-die'])return close('A little notch on the back of the collar strip. Five teeth. The last one is yours.')
  if(!(f.strapped||f.ejected))return close('The clip closes on air.')
  const result=f.ejected?'sled':'punch'
  return say(f.ejected?'The strap has left a stripe across your chest. Everything loose went out into the mountain. One clean impression on the far side of the recorder.':
    'The spring clip releases your cylinder. A cut on the reverse of the strip. No room left for another.',
    once('fifth','Take the counterfoil. Keep the collar strip.',{'return-die':true},null,done('ledger',result,
      {issue:'counterfoil',xp:190,note:'Reno, then the City road scales. The district inspection grille needs all five cuts.'})),exit())
}
export const deeds={
  'mortgage-glass':medical,'mortgage-pump':medical,'mortgage-pulse':medical,
  'overseer-map':table,'overseer-wire':orders,'roll-reader':spindle,'roll-air':refuge,
  'refuge-red':refuge,'sled-rack':refuge,'waybill-hook':receipt
}

// Campaign deltas go through the ordinary player clock. A held lien and
// release on the same minute are ordered by sync, never by a menu opening.
export function recordPapers(x,change){
  const {s,t,v,api,r,e,f,d,k}=x
  if(change['work-vault']){
    r.work.vault=s.clockMin
    f['paid-sentry']=!!f['relay-sold']
  }
  if(change['v-meter']==='relic')redeemInspection(r,s,'vault')
  if(change['blank-notice'])t.v26_blank_notice=true
  if(change['pod-dead']){
    endLien(r,s.clockMin)
    if(x.here)api.partyWitness?.('killing')
    api.karma?.(-20)
    api.note('The trace has stopped. The first two orders now travel together.')
  }
  if(change['v-read']){
    t.v26_exemptions_known=true
    api.note('PURGE   '+air(f)+'. Menus hold the needle. Six seconds per combat round.')
  }
  if(change['cam-a']){
    sync(r,s.clockMin)
    if(f['v-cede']){
      e.hold=true
      t.maren_surrender=true
      announce(r,s.clockMin,'The account closes into a frozen lien. The emergency lever is still live.')
    }
    if(f['v-destroy'])outage(r,s.clockMin,'uplink')
    t.v26_halvorsen_page=!!f.page
    t.v26_uplink_blown=!!f['v-destroy']
    t.v26_linked=!!f['v-link']
    t.v26_cosigner=f['v-sign']
    if(t.v26_cosigner)k.command=1
  }
  if(change['return-die']){
    t.v26_counterfoil=true
    t.maren_holt_outcome=f['pod-dead']?'disconnected':f['v-cede']?'escrow':f.litter?'litter':f['pod-fit']?'stable':'below'
    t.maren_alive=!f['pod-dead']
    t.maren_care=!!(f['pod-fit']||f.litter)
    announce(r,s.clockMin,'The recorder has stamped all five impressions. Report to the old road scales for inspection.')
  }
}

export function spill(x){
  const {f,t,api,s,k,v}=x
  if(f.ejected||f['return-die'])return false
  Object.assign(f,{ejected:true,air:0,purging:false,'v-safe':true,strapped:true,page:false})
  t.v26_halvorsen_page=false
  for(const key of ['tracing','ledger','bank-wire','folio','buyers','facsimile','clip','reel','tap-one','axle','vote'])delete k[key]
  if(x.here&&s.companion&&!f.refuge){
    // A separated party member remains at the actual post. No offscreen
    // death is invented, no one riding the sled in two places at once.
    const cp=s.companion
    cp.waitingZone=cp.zoneId='mapper-'+v.here
    cp.waiting=true
    f.separated=true
  }
  api.hurt(12)
  api.note('The straps catch you by the ribs. The loose papers blow away. The brass strip is safe.')
  return true
}

// The active counter lives in the visit as integer centiseconds. Keep the
// sub-centisecond carry in the save. Local transfers and modal choices
// do not consume air. Turn-based combat uses a round edge, not wall time.
export function meter(x,units){
  const {f,api}=x
  if(!f.purging||units<=0)return
  const before=f.air
  f.air=Math.max(0,f.air-units)
  if(!f.air)return spill(x)
  if(Math.ceil(f.air/1000)!==Math.ceil(before/1000)||f.air<=1000&&Math.ceil(before/100)!==Math.ceil(f.air/100))
    api.note(air(f)+'    Refuge handle past the work drum.')
}
export function breathe(session,r){
  let battle=0,pressed=false
  const timer=(elapsed)=>{
    const {api,visit:v}=session,f=v.flags
    if(f.ejected&&f['rescue-pending']&&session.fromRoad){
      if(v.here==='waybill'){delete f['rescue-pending'];return}
      if(pressed||!api.free()&&!api.extract?.())return
      pressed=true
      const stop=session.root.maps.find(m=>m.id==='waybill')
      session.fromRoad(stop.id,stop.spawn).then(moved=>{
        if(moved)delete f['rescue-pending']
      }).catch(err=>api.warn(err.message)).finally(()=>{pressed=false})
      return
    }
    if(!f.purging)return
    let units=0
    if(api.battle()){
      const round=api.state.combat.round||1
      units=Math.max(0,round-battle)*600
      battle=round
    }else{
      battle=0
      const dt=(f['air-slice']||0)+Math.round(elapsed*1000)
      units=Math.floor(dt/10000)
      f['air-slice']=dt%10000
    }
    if(units&&meter({session,s:api.state,v,t:api.state.story,k:v.tokens,f,api,here:api.partner?.()},units))
      f['rescue-pending']=!!session.fromRoad
  }
  return timer
}
