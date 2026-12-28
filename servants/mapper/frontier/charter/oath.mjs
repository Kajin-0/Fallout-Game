import {say,text,exit,back,close,choose as act,alive} from './counter.mjs'
import {end,current,names,elected,attending,hearing,quorum,carrier,crewOpen,lost,angry,support,worker,count} from './watch.mjs'
import {districtCase} from './proof.mjs'
import {amendments} from '../amendments.mjs'

export const costs={
  lupe:['Lupe','Modoc','The Crane farm and nine years under a borrowed name.'],
  ada:['Ada','Redding','Her family’s borrowed water claim.'],
  stark:['Stark','Vault City','His command. The Core watch could go to paid men.'],
  bex:['Trix','Vault City','Safe passage at the Gate.'],
  jora:['Della','Modoc','Her family’s names go to Acquisition.'],
  kess:['Roxy','Vault City','One safe house, including its address.'],
  'g-mort':['Mort','Gecko','The county reopens a fraud case.'],
  vern:['Vern','Redding','His pension claim.'],
  salma:['Elder Salma','Vault City','Her borrowed ration card and bunk.']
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
  if(f.operation==='D'&&f.stairs&&!f['bridge-held'])return close('The pay detail is on the hearing floor. Nobody at the wheel. The brake chain hangs loose.')
  if(f['bridge-held'])return close('A kitchen hand sits with her back against the brake wheel. “I got it.”')
  if(!f.reader)return close('The Chamber must accept the cylinder before the brake will turn.')
  return say('It takes a full turn. From up here you can pin the bridge against its stops. If you leave it open somebody can still reach the launch handle.',
    support(x).length>0&&act('Leave a pledged crew on the bridge.',{'bridge-held':'relief'},'held'),
    act('Set the flywheel brake.',{'bridge-held':'brake'},'held'),exit('Risk the bridge.'))
}
function pen(x){
  switch(x.f.oath){
    case 'lupe':return text(x.f['ruth-here']&&!x.d['m-ruth']?'Ruthie shakes her head. Once.':null,
      '“Lupe Ortega. I haven’t said that out loud since my mother could hear it.”',
      '“And that one’s alive. Ate two bowls at my table, so I’d know.”',
      'Before she can sit down, a line goes through the Crane farm.')
    case 'ada':return 'Ada lays the tongue of a boot beside a small white cup. “My brother’s dead. You got the wrong one.”\n\nThe water claim goes back in the box.'
    case 'stark':return '“One short every Thursday. I was taking the shirts.” He turns the insignia over so it won’t roll. A corporal takes the watch.'
    case 'salma':return '“I counted the shifts. I know this face.” She needs help with the pin on her bunk tag.'
    default:return '“Yes. We worked together. Ask anyone.” The man with the heavy book gets a good look at both of you.'
  }
}
function naming(x){
  const {s,f}=x
  const n=s.profile?.name
  const name=(label,id)=>act(label,{title:id},'file')
  return say('The key turns. One name goes under the heading LIVING.',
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
  if(!quorum(x))return say('Both seals are cold. No civic hearing. The maintenance door by the pumps will open on your name alone.',
    current(x)===1&&act('Take the load indicators down. Reach the feeder room through the inspection run.',{aborted:true,indicators:true}),
    current(x)===2&&end(x,'C','Give up the floor. Clear the emergency lever.',{aborted:true,bypass:true}),
    exit())
  if(f.oath||f['no-witness'])return close(text(f.oath?'“Living, '+civilName(x.s,f.title)+'. Keep the brass.”':'“Death entry stands.”',
    f['bridge-held']?'“Call the roll at the lectern.”':f.operation==='D'?'“The watch has come inside to hear you. The launch chain is exposed.”':'“The launch handle is still in reach. Put a hand on the brake through the service hatch or take your chances at the lectern.”'))
  if(current(x)!==1||!districtCase(v))return close('Three impressions, the case number and the original counterfoil. Nothing else will do.')
  if(key==='apron')return say('The stretcher comes down. The truck rolls out of the frame. A clerk seals the reel by itself. “Fuel hearing. Not the register.”',
    back('Return to the desk.'))
  const counsel=witnesses(x)
  if(key==='none')return say('Without an oath the death stands. They can still hear accusations. No stay of release and no public abolition.',
    end(x,f.operation,'Decline proof. Let the record stand.',{'no-witness':true,reader:true},'file'),back('Take a recess.'))
  if(key==='neighbors')return say(text('“We use the birth books, not the property index. If your witness is lying we keep the bond. If they’re telling the truth we find out what’s on loan.”',
    !counsel.length&&!d['wash-count']&&!f['salma-met']?'The woman at the wash trough counted your shifts. The bench can recess for her.':
      !counsel.length?'There is nobody left at the rail.':'Whose entry shall I fetch?'),
    counsel.map(w=>back(w.name+' · '+w.place,'call:'+w.id)),back('Let the record stand.','none'),exit('Call a recess.'))
  if(key.startsWith('call:')||key.startsWith('match:')){
    const person=counsel.find(w=>w.id===key.split(':')[1])
    if(!person)return close('The gallery is empty. The entry is going back.')
    const {name,place,bond,id}=person
    if(key.startsWith('call:'))return say(text(name+' steps forward. “Ask me in front of everybody. I won’t step up a second time.”',
      'At stake now: '+bond),back('Compare the birth entry.','match:'+id),
      act('Let '+name+' go. I won’t ask again.',{['spare-'+id]:true},'neighbors'),exit('Let me think.'))
    const alt=!attending(x,'seal')
    if(!canOffer(x,id))return close('No witness.')
    return say(text(place+' · Birth entry matches. '+(alt?'The alternate turns the cylinder.':'The registrar checks the return stamp.'),
      '“Thumb right here. Do you understand what you’re doing?”\n“Yes.” A key drops. '+bond,
      prestige(id)?'One public commitment. Choose the seat after swearing.':'The oath opens the questioning. No seat is promised.'),
      end(x,f.operation,low?'That one knows me. Turn it.':'You know where to find them if they’re wrong. Turn the key.',{
        oath:id,matched:place,reader:true,officer:alt?'alternate':'registrar'},'pledge',{issue:'birth-key'}),
      back('No. Go back to the birth books.','neighbors'),exit())
  }
  return say('“Who is alive?”\n\nThree survey returns. Case number. Original return punch. The brass heel marks are exactly where you remember.',
    back(low?'I put my feet right here. Ask who swept round them.':'Seat the cylinder. Bring the birth books.','neighbors'),
    x.k.reel&&!f['nav-filed']&&act('Lodge the transfer reel for testimony. Separate docket.',{'nav-filed':true},'apron'),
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
    add(worker(x),'freed',x.low?'People! In here!':'Bring the freed workers to the doors.',false)
  }
  return list
}
function debate(x,key,actor,id){
  const {f}=x,seat=id.slice(5),name=names[seat]
  if(!hearing(x)||!quorum(x)||!attending(x,seat))return close('No summons to the floor.')
  if(current(x)<2)return close('“Have them open the books. Then we’ll see.”')
  if(f['floor-closed'])return close(f['vote-'+seat]?'“On record. I remember it.”':'“You heard my answer.”')
  if(key==='public')return close('The gallery repeats the commitment. The clerk wets his thumb.')
  const options=exhibits(x,seat)
  const old=f['vote-'+seat]
  const firm=old&&!f['promise-'+seat]
  const proposal=(!old&&prestige(f.oath)&&!f.pledged)&&act('Ask '+costs[f.oath][0]+' to bind this seat.',{['vote-'+seat]:'pledge',pledged:seat,['promise-'+seat]:true},'public')
  return say(text(name+' · '+(old?'Aye.':'Undecided.'),old&&firm?'The exhibit is bound in.':
    ({chair:'“You agree you’ve been paid for one death. What do I do about the second?”',
      civil:'“How many of those hands could leave their post and come in here?”',brass:'“They want prosecutions. I can give them one. Show me who got paid.”'})[seat]),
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
  if(!hearing(x))return close('Even the brass is cold.')
  if(!quorum(x))return close('No hearing. Use the emergency connection at the terminal.')
  if(current(x)<2)return close('“The Registrar is at the Vault 8 terminal. Behind the desk.”')
  if(f['floor-closed'])return close(text(f.majority?'The motion carries.':'Less than two. The motion is lost.',
    f.stayed?'A marked letter goes to the balcony. On the steps three men take their hands off the wheels.':
      t.won_floor?'Your name is back on the rolls. The burning orders are still moving.':'The order still stands.',
    f.stayed&&!f.split&&f.operation==='A'?'Take the service hatch to the balcony.':
      'The emergency lever in the plant. Or go through to the Chief.'))
  const alive=elected.filter(q=>attending(x,q))
  return say(text('The roll · Two ayes required. '+alive.map(id=>names[id]+(f['vote-'+id]?' for':' waiting')).join('. ')+'.',
    count(x)<2?'Fewer than two votes will lose this watch.':!f.oath?'This can expose crimes. It cannot stay release.':
      e.dispatch||x.clock.left<=Math.max(0,e.bellAt+1080-x.s.clockMin)?'The order is already running or leaves before the count.':
        'The floor can stay release.',
    !f['bridge-held']?'Nobody is on the bridge.':'The bridge is secure.'),
    end(x,f.operation,'Call the roll. Close the third watch.',{'floor-closed':true,bypass:true},'count'),
    exit('Keep the floor open.'))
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
  'heels-at-chamber-hatch':(x,...args)=>x.f.custody?turn(x,...args):close('A narrow flight of steps to the brake. The watchmen have been drinking their soup here.')
}
