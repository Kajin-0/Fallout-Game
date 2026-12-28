import {choose as act,once,say,back,exit,close,text,done} from './counter.mjs'
import {sync,endLien,outage,announce} from '../almanac.mjs'
import {bankKey,signature} from './signatures.mjs'
import {fallen} from './yard.mjs'
import {redeemInspection} from '../continuity.mjs'

// The case remains on the clock while the player decides what it is worth.
// Preview a pair, then commit it as a single field transaction. No interval
// between the pulls to launder a lien, a second command key or a lost page.
export const cams={
  page:['Master drive','Take Halvorsen’s original exemption punch and transfer record.'],
  blow:['Blow the uplink','Destroy the relay (up to 4 extra days). Locks out linking, co-signing, and surrender.'],
  link:['Link the towns','Wire Gecko, Modoc, and Vault City under one line. Locks out co-signing, sabotage, and surrender.'],
  sign:['Co-sign','Mint a Guild command key. Locks out linking, sabotage, and surrender.'],
  cede:['Surrender to the hold','Surrender into Maren’s frozen hold (Shadow path only; no name restoration, oath, or command).'],
  jam:['Stuff the chute','Open the vents and kill the relay—shredding the Master drive record even if you took it.']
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
  if(set.includes('jam')&&set.includes('page'))return 'The feed swallows the record—both the original exemption and the transfer sheet will be shredded.'
  if(set.includes('cede'))return 'Irreversible: keep Maren’s pod alive. Only the Shadow settlement stays open, with no extra delay.'
  if(set.includes('sign'))return 'Draws a second command key with '+signature(signatory(x))+'. '+(e.dispatch?'Too late to withdraw the filing before dispatch.':'The filing stays open until both keys turn back in Vault City.')
  if(set.includes('link'))return 'All three towns hear each other on one line. No replacement tenant can be named, and command access will be refused.'
  return 'Buys '+(e.dispatch||e.hold?0:Math.min(4,12+r.base-r.deadline))+' extra days and knocks out one relay—though the depot clocks keep running.'
}
export function pull(x,a,b){
  const valid=choices(x),set=[a,b]
  if(x.f['cam-a']||!x.f.purging||!pair(a,b)||!set.every(k=>valid.includes(k)))return null
  const has=k=>set.includes(k)
  const page=has('page')&&!has('jam')
  const until=has('jam')||has('sign')
  return once('v-pulled','Turn both cams and release the drum.',{
    'cam-a':a,'cam-b':b,page,'v-link':has('link'),'v-sign':has('sign')?signatory(x):false,
    'v-cede':has('cede'),'v-destroy':has('blow')||has('jam'),'v-jam':has('jam'),
    ...until&&{purging:false,'v-safe':true}
  },'out',{xp:180,...page&&{issue:'folio'},...has('jam')&&{tokens:{'wash-slip':-1}}})
}
const air=f=>'AIR    '+Math.ceil((f.air||0)/100)+' s'
function spindle(x,key){
  const {f,k}=x
  if(!f['v-read'])return close('The work drum has no case number loaded yet—release the light table first.')
  if(f['cam-a']||f['return-die']||key==='out')return close(text('The brass cylinder rolls back into your hand.',
    f['v-safe']?'The air needle has stopped falling. Strap into the rescue sled.':air(f)+' · Pull the big red refuge handle, or make a run for the rescue sled.'))
  if(!f.purging)return close('Both stops have dropped out—the work drum is idle.')
  const list=choices(x)
  const [,a,b]=key.split('-')
  if(key.startsWith('turn-')){
    const c=pull(x,a,b)
    return say(text(cams[a][0]+'   /   '+cams[b][0],preview(x,a,b)),c,back('Reset both stops.'),exit('Check air.'))
  }
  if(key.startsWith('pick-'))return say(cams[a][0]+'   ·   '+cams[a][1],
    list.filter(b=>pair(a,b)).map(b=>back(cams[b][0],'turn-'+a+'-'+b)),back('Let go of the cam.'))
  if(key==='interlocks')return say('To link the towns or pull a co-signed command key, you must also take the Master drive—and those two lock out each other, sabotage, and surrender. Surrendering into Maren’s hold has to happen before damaging the uplink. Stuffing the laundry slip into the chute shreds the Master drive paper.',
    back('Set the first stop.','first'),exit('Leave the drum.'))
  if(key==='first')return say('Pick two stops—neither locks in until you pull the main lever all the way down.',
    list.map(a=>back(cams[a][0],'pick-'+a)),exit('Step away.'))
  return say(air(f)+'    TWO STOPS\nTake the Master drive first to keep the most options open. Surrendering into Maren’s frozen account takes your place forever.'+
    (k['wash-slip']&&x.low?' That greasy laundry slip can jam the sorter.':''),
    back('Test the interlocks.','interlocks'),exit('Try to reach shelter first.'))
}

function medical(x,key,source,id){
  const {s,f,api,low,skill,k}=x
  if(f['pod-dead'])return close('The pod glass is clear. The small triangle of regrown hair is still visible, and the envelope holding her mitten has been sealed.')
  if(key==='care')return close('The coolant tube runs clear again. Moving her on a litter takes a second pair of hands—and if you surrender your claim into her account, nobody can move her until the depots go cold.')
  if(key==='kill')return say('Unplugging the pod stops her life trace—the bank will know right away, letting the second clearance roll out alongside the first. In return, you get a live cell to run the refuge air pump.',
    once('pod-loss','Pull the plug and take the emergency cell.',{'pod-dead':true,'pod-fit':false},'cold',{issue:'air-cell'}),
    exit('Leave it plugged in.'))
  if(!f['pod-seen']&&key!=='read')return say('TENANT 04    MAREN HOLT\nKLAMATH    2269\nSUSPENDED / IN-ESCROW LEGACY HOLDOVER\nBALANCE: $0.00',
    act(low?'Warm her hand.':'Warm her mitten between your palms and tuck it back.',{'pod-seen':true},'read'),exit())
  if(key==='read')return say('No movement—just a tiny triangle of hair growing back where someone shaved her head for the sensors.',
    back('Is this my line?','account'),exit('Take your hands away.'))
  if(key==='account')return say('No—the bank can’t collect a cent from her or discharge her. While she stays alive here, she buys one extra day between the first two clearance orders—and you can surrender your claim into her account at the work drum.',
    act('Look at the separate life-support pump.',{'pod-terms':true},'start'),exit())
  if(f['v-cede']||f['return-die'])return close('Her pod’s supply runs independently of the vault rooms, though the gauge is still ticking down—it won’t last forever.')
  return say(f['pod-fit']?'The pod glass feels warm, and a folding litter waits at the end of the row.':'The coolant is turning cloudy, and the supply line twitches once a second.',
    !f['pod-terms']&&back('Does my name go on this line?','account'),
    !f['pod-fit']&&(skill('repair',48)||s.bag.wrench)&&act('Flush the pump and steady the pressure.',{'pod-fit':true},'care',{xp:62}),
    !f['pod-fit']&&(skill('doctor',44)||skill('firstAid',50))&&act('Stabilize Maren for removal. [Medicine]',{'pod-fit':true},'care',{xp:62}),
    f['pod-fit']&&!f.litter&&(x.here||f['shark-gate']||f['joint-count'])&&act('Arrange a staffed litter after shutdown.',{litter:true},null,{note:'Litter standing by. Maren stays on life support until you isolate the depots.'}),
    back('Trace the line to the plug.','kill'),exit('Keep the pump running.'))
}

function table(x,key){
  const {k,t,f,low}=x
  if(f['v-read'])return close(f.purging?air(f)+' — Find the work drum east past the white margin.':'The light-table motor has run down.')
  if(key==='water')return say('GECKO · POSEIDON REACTOR CORE · EXEMPT\nTurn the wheel a notch and Mina’s kitchen lights up on the map.',
    back('Hold the wheel against the stop.','homes'))
  if(key==='homes')return say('RESIDENTIAL QUARTERS · NOT EXEMPT\nThe next lighted box matches the loading step of Ruthie’s barn in Modoc.',
    back(low?'Corn?':'Turn again.','seed'))
  if(key==='seed')return say('SEED RESERVE · EXEMPT\nCREEK HOMESTEADS · NOT EXEMPT\nVault City Proper—the Inner Wall and Vault 8 stay marked white.',
    back('Find the laundry yard.','home'))
  if(key==='home')return say('The pointer traces past a bedroom wall, turns a corner, cuts straight through a second bed, and doubles back once more to count how many sleep there.',
    back('Keep your hand on the wheel.','quiet'))
  if(key==='quiet')return say('VAULT CITY · STACKS · NOT EXEMPT\n\nThe parcel motor whirs to a stop.',
    back('Wait until it stops pulling.','signed'),exit('Step away without releasing the table.'))
  if(key==='signed')return say('A red boundary loops around the Outer Courtyard and the Stacks. Halvorsen signed the buffer as a heating cut—the Guild’s flame punch went in later. Above your claim strip sits Calloway’s name, struck through.',
    back(t.ardenVaultLogRead?'Show me the refusals.':low?'Who pick me?':'Who gave you my name?','two'))
  if(key==='two')return say('On the film strip, the second candidate yanks his hand off the scanner. Your own hand appears next—with an empty box where your consent should be.',
    act('Release the table and start the air test.',{'v-read':true,purging:true,air:(f['air-rated']||180)*100},null,{xp:96,note:'Air dropping! Head east to the work drum, then down the steps to the refuge—two drum pulls, then the rescue sled.'}),
    exit('Hold it a little longer.'))
  return say(k.tracing?'You lay the bank tracing over the glass, and the roller wheel turns beneath your wrist.':
    'The entire district is mapped across these rollers. Crank the parcel drum by hand to find your street.',
    back(k.tracing?'Ease the tracing over the light and turn it.':'Turn it until the edge meets the pin.','water'),exit('Let go.'))
}
function orders(x,key,source,id){
  const {f,t,k,e,s,v,low}=x
  if(!f['v-read'])return close('A sharp spark jumps across the intercom terminals—the light table is still in use.')
  if(f['wire-off'])return close('The intercom line is dead.')
  const who=signatory(x)
  if(!who)return close('No answer—the automated trespass circuit runs on its own.')
  const keyDeal=f['second-key']||f['joint-count']
  if(key==='cut')return close('You cut the wire dead, though the air gauge keeps falling.')
  if(key==='less')return close(f['driver-lost']?'The voice agrees to her terms—there goes your second driver.':
    '“All our families, or none of us. We’re keeping the keys.”')
  return say(text(air(f),who===bankKey?'“Haskell, Sierra Escrow. I’m calling in your account right now.”':
    keyDeal?'“Who did you hand the other key to?”':'“You could’ve had a steady salary. I’m offering you an interest in the business.”'),
    who!==bankKey&&keyDeal&&!f['key-told']&&act('Name the driver and let her make an offer.',
      {'key-told':true,'driver-lost':!!f['forced-driver']},'less'),
    act('Cut the intercom line.',{'wire-off':true},'cut'),exit('Put the receiver down.'))
}
function refuge(x,key,source,id){
  const {k,f,low,skill,stat,v}=x
  if(!f['v-read'])return close('The return circuit only lights up once the light table releases.')
  if(f.ejected)return close('A broad dent mars the steel bulkhead where the emergency door sprang open.')
  if(id==='sled-rack'){
    if(f.strapped)return close('The rescue sled points up the tunnel grade toward the surface recorder.')
    return say(f['cam-a']?'Clip your cylinder into the return slot—the work drum will not turn again after this.':
      'Launch without pulling the work drum? The recorder will stamp your case, but you’ll lose every vault decision.',
      act('Fasten the straps and commit the return.',{strapped:true,purging:false,'v-safe':true}),
      exit('Leave the catch open.'))
  }
  if(id==='roll-air'){
    if(f['v-billed'])return close('Both guards are busy explaining compound interest to an automated audit terminal.')
    if(key==='sum')return say('Eleven masked intruders have been here five calendar years apiece. How many total years of vault air do they owe?',
      act('Fifty-five years.',{'v-billed':true},'done',{xp:70}),
      act('Five years.',{'missed-audit':true},'wrong'),exit('Count again.'))
    if(key==='wrong')return close('Five years of air for eleven men doesn’t balance—the audit won’t close.')
    if(key==='done')return close('The audit switches to the intruders, and a ceiling gun swivels with it—popping the refuge door open.')
    return say(air(f)+' — An audit pointer demands to know who used up the vault’s air.',
      f['mask-reel']&&back('Charge the eleven men in masks.','sum'),
      skill('science',72)&&act('Audit the eleven intruders yourself. [Science]',{'v-billed':true},'done',{xp:70}),
      exit('Leave it running.'))
  }
  if(f.refuge)return close('Cabin pressure holds steady, and the handle stays locked down.')
  const finish=label=>act(label,{refuge:true,purging:false,'v-safe':true},'safe')
  return say(text(air(f),'The emergency air reserve sits behind this red handle, though it springs back the moment you let go. Once the valve holds, the work drum goes dead.'),
    k['air-cell']&&finish('Plug in the emergency cell to hold the valve down.'),
    (f['v-billed']||f.strokes)&&finish('Give it one last pull and shut the airlock.'),
    !f.strokes&&act('Pump the red handle hard to build pressure.',{strokes:true},'turn'),exit('Return to the work drum.'))
}
export function receipt({f,k,t}){
  if(f['return-die'])return close('Five crisp notches line the back of your collar strip—the last cut is yours.')
  if(!(f.strapped||f.ejected))return close('The spring clip snaps shut on empty air.')
  const result=f.ejected?'sled':'punch'
  return say(f.ejected?'The harness strap left a bruise straight across your chest, and every loose paper blew out into the mountain—yet one clean fifth impression sits on the far side of the recorder.':
    'The spring clip releases your cylinder with a fifth cut stamped cleanly on the strip—no room left for another.',
    once('fifth','Take the counterfoil and keep the collar strip.',{'return-die':true},null,done('ledger',result,
      {issue:'counterfoil',xp:190,note:'Head back through New Reno to the Vault City road scales—the inspection grille needs all five cuts.'})),exit())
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
    api.note('Maren’s life trace just stopped—the first two clearance orders now roll out together.')
  }
  if(change['v-read']){
    t.v26_exemptions_known=true
    api.note('AIR PURGE   '+air(f)+'. Menus pause the countdown; combat costs 6 seconds per round.')
  }
  if(change['cam-a']){
    sync(r,s.clockMin)
    if(f['v-cede']){
      e.hold=true
      t.maren_surrender=true
      announce(r,s.clockMin,'Your account locks into a frozen lien, though the emergency lever back home is still live.')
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
    announce(r,s.clockMin,'The recorder stamped all five cuts on your cylinder. Report to the Vault City road scales for inspection.')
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
  api.note('The sled straps yank you by the ribs as every loose paper blows away—at least the brass collar strip is safe.')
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
    api.note(air(f)+' — Pull the refuge handle past the work drum!')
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
