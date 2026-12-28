import {say,text,exit,back,close,choose as act,alive} from './counter.mjs'
import {end,current,names,elected,attending,hearing,quorum,carrier,crewOpen,lost,angry,support,worker,count} from './watch.mjs'
import {districtCase} from './proof.mjs'
import {amendments} from '../amendments.mjs'

export const costs={
  lupe:['Lupe','Modoc','Her claim on the Crane farm and nine years under a borrowed name.'],
  ada:['Ada','Redding','Her family’s borrowed water claim.'],
  stark:['Stark','Vault City','His command—the Core watch could be handed over to hired mercenaries.'],
  bex:['Trix','Vault City','Her safe passage through the Vault City gate.'],
  jora:['Della','Modoc','Her family’s names get turned over to the Acquisition office.'],
  kess:['Roxy','Vault City','One underground safe house, address and all.'],
  'g-mort':['Mort','Gecko','Gecko’s county office reopens his old fraud case.'],
  vern:['Vern','Redding','His pension claim.'],
  salma:['Elder Salma','Vault City','Her borrowed ration card and tenement bunk.']
}
const reductions=['lupe','ada','stark']
export const prestige=id=>reductions.includes(id)
export function witnesses(x){
  const {v,f,t,d,here,s}=x
  if(f.oath||f.withdrawn||f['v-cede']||f['no-witness']||!quorum(x))return []
  const service=here&&s.companion&&s.companion.hp!==0&&!x.dead(here)&&!s.companion?.hostile&&
    !f['left-'+here]&&crewOpen(x)
  const met=v.seen||{}
  const pool={
    lupe:met['m-lupe']&&t.lupe_witness_ready&&!d['m-lupe']&&!t.lupe_dead&&!lost(x,'creek')&&crewOpen(x),
    ada:met.ada&&f['emil-named']&&f['ada-covered']&&!d.ada,
    stark:met.posting&&f.exposed&&!d.posting&&attending(x,'posting')&&!angry(x),
    bex:here==='bex'&&service&&!t.trixBetrayed,
    jora:here==='jora'&&service&&t.joraFreed,
    kess:here==='kess'&&service&&!t.chiefServant,
    'g-mort':here==='g-mort'&&service&&met['g-mort']&&!t.mort_departed,
    vern:here==='vern'&&service&&met.vern&&!t.vern_departed
  }
  if(!Object.entries(pool).some(([id,can])=>can&&!f['spare-'+id])){
    pool.salma=met['wash-count']&&f['salma-met']&&!d['wash-count']&&!f['salma-lost']&&
      !t.salmaDead&&!t.salmaSold&&!lost(x,'stacks')
  }
  return Object.keys(pool).filter(id=>pool[id]&&!f['spare-'+id]).map(id=>{
    const [name,place,bond]=costs[id]
    return {id,name,place,bond}
  })
}
function bridge(x){
  const {f}=x
  if(f.operation==='D'&&f.stairs&&!f['bridge-held'])return close('The guard pay detail is down on the hearing floor, leaving nobody at the wheel. The brake chain hangs slack.')
  if(f['bridge-held'])return close('A kitchen hand sits with her back braced against the brake wheel. “I got it.”')
  if(!f.reader)return close('The Chamber terminal must accept the survey cylinder before this brake wheel will unlock.')
  return say('The wheel takes a full turn to lock. From up here you can pin the bridge against its stops—leave it open and someone can still reach the launch handle.',
    support(x).length>0&&act('Station a pledged crew to hold the bridge.',{'bridge-held':'relief'},'held'),
    act('Lock the flywheel brake yourself.',{'bridge-held':'brake'},'held'),exit('Leave the bridge unguarded.'))
}
function pen(x){
  switch(x.f.oath){
    case 'lupe':return text(x.f['ruth-here']&&!x.d['m-ruth']?'Ruthie shakes her head. Once.':null,
      '“Lupe Ortega. I haven’t said that out loud since my mother could hear it.”',
      '“And this one’s alive—ate two bowls of stew at my table, so I’d know.”',
      'Before she even sits down, the clerk draws a black line through the Crane farm deed.')
    case 'ada':return 'Ada sets a worn boot tongue beside a small white cup on the bench. “My brother’s the one who died. You marked the wrong person dead.”\n\nThe clerk drops her family’s water claim straight back into the forfeiture box.'
    case 'stark':return '“One prisoner short every Thursday—because I was the one sneaking out the shirts.” Stark lays his rank insignia face-down on the bench as a corporal steps in to take his watch.'
    case 'salma':return '“I counted every shift on the wash trough. I know this face.” Her hands shake so badly she needs help with the pin on her surrendered bunk tag.'
    default:return '“Yes, they’re alive. We worked together—ask anyone.” The clerk holding the heavy ledger takes a long, hard look at both of you.'
  }
}
function naming(x){
  const {s,f}=x
  const n=s.profile?.name
  const name=(label,id)=>act(label,{title:id},'file')
  return say('The brass key clicks home. The clerk dips his pen to enter one name under the heading LIVING.',
    name('Lot #09.','lot'),name('Thirteen.','thirteen'),n&&name(n+'.','chosen'))
}
export const civilName=(s,id)=>id==='lot'?'Lot #09':id==='chosen'?s.profile?.name:'Thirteen'
function office(x,key){
  const {v,low,k,f,d}=x
  if(!hearing(x))return close('There is no open claim before this bench.')
  if(key==='pledge'&&f.oath&&!f.title){
    // Hold the responses and music until the stroke has finished. No
    // cutaway or interjection. The oath and the price already stand.
    return {...say(pen(x),back('Take the brass key.','name')),pen:f.oath==='lupe'}
  }
  if(f.oath&&!f.title)return naming(x)
  if(!quorum(x))return say('Both registrar seals are cold—there will be no civic hearing today. The maintenance door by the pumps will open on your name alone.',
    current(x)===1&&act('Pull the load indicators down and reach the feeder room through the inspection run.',{aborted:true,indicators:true}),
    current(x)===2&&end(x,'C','Give up the hearing floor and clear the emergency lever.',{aborted:true,bypass:true}),
    exit())
  if(f.oath||f['no-witness'])return close(text(f.oath?'“Living, '+civilName(x.s,f.title)+'. Keep the brass key.”':'“The death entry stands.”',
    f['bridge-held']?'“Call the roll at the lectern.”':f.operation==='D'?'“The watch has come inside to hear you, leaving the launch chain exposed.”':'“The launch handle is still within reach. Lock the brake through the service hatch, or take your chances at the lectern.”'))
  if(current(x)!==1||!districtCase(v))return close('You need all three survey impressions, the case number, and the original counterfoil. Nothing else opens a hearing.')
  if(key==='apron')return say('The film plays—the stretcher comes down, the truck rolls out of frame—and a clerk seals the reel on its own. “Fuel inquiry. Not the birth register.”',
    back('Return to the desk.'))
  const counsel=witnesses(x)
  if(key==='none')return say('Without a sworn witness, your death certificate stands. The council can still hear your charges, but they cannot halt the sweep order or pass public abolition.',
    end(x,f.operation,'Decline proof and let the death record stand.',{'no-witness':true,reader:true},'file'),back('Take a recess.'))
  if(key==='neighbors')return say(text('“We verify identity through the birth books, not the property index. If your witness lies, we seize their bond. If they tell the truth, we call in whatever they hold on loan.”',
    !counsel.length&&!d['wash-count']&&!f['salma-met']?'Elder Salma at the wash trough counted your shifts—the bench can recess to summon her.':
      !counsel.length?'There is nobody left at the rail willing to swear.':'Whose birth entry shall I fetch?'),
    counsel.map(w=>back(w.name+' · '+w.place,'call:'+w.id)),back('Let the record stand.','none'),exit('Call a recess.'))
  if(key.startsWith('call:')||key.startsWith('match:')){
    const person=counsel.find(w=>w.id===key.split(':')[1])
    if(!person)return close('The gallery is empty. The clerk slides the birth book back onto the shelf.')
    const {name,place,bond,id}=person
    if(key.startsWith('call:'))return say(text(name+' steps up to the rail. “Ask me in front of everybody now—I won’t step up a second time.”',
      'At stake now: '+bond),back('Compare the birth entry.','match:'+id),
      act('Let '+name+' go. I won’t ask again.',{['spare-'+id]:true},'neighbors'),exit('Let me think.'))
    const alt=!attending(x,'seal')
    if(!canOffer(x,id))return close('No witness.')
    return say(text(place+' · Birth entry matches. '+(alt?'The alternate registrar turns the cylinder.':'The registrar checks the return stamp.'),
      '“Thumbprint right here. Do you understand what you’re forfeiting?”\n“Yes.” A brass key drops onto the desk. At stake: '+bond,
      prestige(id)?'Their standing earns you one public commitment—pick which council seat to bind after swearing.':'Their oath opens the questioning, though no council seat is promised.'),
      end(x,f.operation,low?'That one knows me! Turn the key.':'You know where to find them if they’re lying. Turn the key.',{
        oath:id,matched:place,reader:true,officer:alt?'alternate':'registrar'},'pledge',{issue:'birth-key'}),
      back('No—stop. Go back to the birth books.','neighbors'),exit())
  }
  return say('“Who here claims to be alive?”\n\nThree survey returns, the case number, and your original return punch sit on the desk. The worn brass heel marks on the floor are right where you remember standing.',
    back(low?'I put my feet right here! Ask who swept around them.':'Seat the cylinder and bring out the birth books.','neighbors'),
    x.k.reel&&!f['nav-filed']&&act('Lodge the transfer reel as separate testimony.',{'nav-filed':true},'apron'),
    back('Don’t call a witness.','none'),exit())
}
const canOffer=(x,id)=>hearing(x)&&quorum(x)&&districtCase(x.v)&&witnesses(x).some(p=>p.id===id)
const pair=x=>['carbon',...Object.keys(amendments)].filter(id=>x.k[id]).length>1

export function exhibits(x,id){
  const {f,t,k,e,d,v}=x
  const list=[]
  const add=(ok,tag,label,proof=true)=>{if(ok)list.push({tag,label,proof})}
  if(id==='brass'){
    add(k.ledger,'ledger','File the assay convoy leak ledger.')
    add(k['hit-orders'],'orders','Read the hit orders into the record.')
    add(x.here==='vern'&&!x.dead('vern'),'vern','Let Vern testify.',false)
    add(carrier(x),'transit','Give Cass’s transit privileges to the census escorts.',false)
  }
  if(id==='chair'){
    add(k.print||t.intakePrint,'scan','Unfold the preserved intake scan.')
    add(k['black-box'],'box','Play the Depot black box.')
    add(k.folio,'page','File the original exemption punch.')
    add(pair(x),'dates',x.low?'Dead twice?':'Lay the two death dates side by side.')
    add(t.rookBriefed&&attending(x,'brass'),'favor','Call in Castellano’s favor.',false)
    add((t.fitchWitness||f['fitch-rest']==='witness')&&!d.fitch,'fitch','Have Fitch point out the paymaster.',false)
    add(f.flipped&&attending(x,'curve'),'turn','Call Halvorsen back to the bench.',false)
  }
  if(id==='civil'){
    add(e.delegation&&(t.tapePlayed||t.kessHeardTape&&t.pellHeardTape&&t.martaHeardTape),'cells','Let all three cells play Connar’s recording.')
    add(worker(x),'freed',x.low?'Bring the freed people in here!':'Bring the freed workers to the doors.',false)
  }
  return list
}
function debate(x,key,actor,id){
  const {f}=x,seat=id.slice(5),name=names[seat]
  if(!hearing(x)||!quorum(x)||!attending(x,seat))return close('There is no open summons on the floor.')
  if(current(x)<2)return close('“Have the registrar open the birth books first. Then we’ll talk.”')
  if(f['floor-closed'])return close(f['vote-'+seat]?'“My vote’s on the record—I haven’t forgotten it.”':'“You already heard my answer.”')
  if(key==='public')return close('A murmur runs through the gallery as the commitment goes on record. The clerk wets his thumb and turns the page.')
  const options=exhibits(x,seat)
  const old=f['vote-'+seat]
  const firm=old&&!f['promise-'+seat]
  const proposal=(!old&&prestige(f.oath)&&!f.pledged)&&act('Ask '+costs[f.oath][0]+' to call in their pledge and bind this seat.',{['vote-'+seat]:'pledge',pledged:seat,['promise-'+seat]:true},'public')
  return say(text(name+' · '+(old?'Aye.':'Undecided.'),old&&firm?'Your evidence is entered into the record.':
    ({chair:'“You’ve proved someone got paid for one death certificate. What am I supposed to do about the second one?”',
      civil:'“If we open the doors, how many of those workers could actually leave their posts and stand in here?”',brass:'“The council wants prosecutions, and I can deliver one. Show me hard proof of who got paid.”'})[seat]),
    proposal,!firm&&options.filter(q=>!old||q.proof).map(q=>act(q.label,{['vote-'+seat]:q.tag,['promise-'+seat]:!q.proof,
      ...q.proof&&{['filed-'+seat]:q.tag},...q.tag==='transit'&&{'road-ceded':true}},'public')),exit())
}
function turn(x,key){
  const {k,f}=x
  if(!attending(x,'curve')||!hearing(x))return close('There is no answer.')
  if(f.flipped)return close('“I sent you the signature. What else do you want?”')
  const help=key==='curve'
  return help?say('“There. I took that whole block off the heating roll. I wanted them cold enough to move.” He goes on tracing. “That’s my brother’s address.”',
    act(f.custody?'Ask him to testify in custody.':'Ask him to split the bloc. Take his countersignature.',{flipped:true}),exit()):
    say(f.custody?'A voice on the custody wire. “What do you have?”':'“Look at the time. I think we’ve all had enough.”',
      k.folio&&back('Let him run a finger along the original punch.','curve'),exit())
}
function floor(x,key){
  const {e,f,t}=x
  if(f['counter-sale'])return null
  if(!hearing(x))return close('The chamber is empty—even the brass rail is cold.')
  if(!quorum(x))return close('No civic hearing is in session. Use the emergency terminal instead.')
  if(current(x)<2)return close('“The Registrar is waiting at the Vault 8 terminal behind the desk.”')
  if(f['floor-closed'])return close(text(f.majority?'The motion carries—two ayes on the floor.':'Fewer than two ayes. The motion fails.',
    f.stayed?'A stamped stay order goes up to the balcony. On the steps, three runners take their hands off the valve wheels.':
      t.won_floor?'Your name is back on the living rolls, but the burn orders are still moving down the wire.':'The sweep order still stands.',
    f.stayed&&!f.split&&f.operation==='A'?'Take the service hatch up to the balcony to lock it down.':
      'Head for the emergency lever in the plant—or push through to the Chief.'))
  const alive=elected.filter(q=>attending(x,q))
  return say(text('Council roll · Two ayes needed to carry the vote. '+alive.map(id=>names[id]+(f['vote-'+id]?' (Aye)':' (Undecided)')).join('. ')+'.',
    count(x)<2?'With fewer than two votes, you’ll lose this watch.':!f.oath?'Without a sworn oath, this vote can expose crimes—but it cannot halt the sweep order.':
      e.dispatch||x.clock.left<=Math.max(0,e.bellAt+1080-x.s.clockMin)?'The sweep order is already running or will leave before the count finishes.':
        'A majority vote here can halt the sweep order.',
    !f['bridge-held']?'Warning: nobody is guarding the brake bridge.':'The brake bridge is secured.'),
    end(x,f.operation,'Call the roll and close the third watch.',{'floor-closed':true,bypass:true},'count'),
    exit('Keep the floor open for now.'))
}
export function charges(x,change){
  const {t,f,k,e}=x
  if(change.oath){
    t.witness=f.oath
    t.oath_officer=f.officer
    t.witness_cost=costs[f.oath][2]
    if(f.oath==='lupe'){t.crane_claim_lost=true;t.crane_farm='struck'}
    if(f.oath==='ada')t.clinic_water_lost=true
    if(f.oath==='stark')t.stark_relieved=true
    if(f.oath==='salma')t.salma_dispossessed=true
    if(['kess','bex','vern','jora','g-mort'].includes(f.oath))t['bond_'+f.oath]=true
  }
  if(change.title&&f.oath){
    t.tenant_tag=civilName(x.s,f.title)
    k.civic=1
  }
  if(change['road-ceded'])delete e.cass
  if(change.flipped)t.halvorsen_flipped=true
}
export const bench={
  'heels-at-chamber-relay':office,'seat-seal':office,'seat-bonded':office,
  'seat-civil':debate,'seat-chair':debate,'seat-brass':debate,'seat-curve':turn,
  'heels-at-auction-lectern':floor,'seat-tally':floor,'salver-gate':bridge,
  'heels-at-chamber-hatch':(x,...args)=>x.f.custody?turn(x,...args):close('A narrow flight of steps leading up to the brake wheel. The watchmen have been eating their soup on the landings.')
}
