// Read the live record. These inquiries never file a petition, schedule
// an exam, call Swanson, establish evidence or grant a credential.
import {sitting} from './docket.mjs'

export function notice(s,available){
  const f=s.story,t=s.clockMin%1440,called=f.plazaCalled&&!f.act1Outcome
  const counter=available('proconsulExam')
  const exam=globalThis.DistrictLife.examination(s,counter).line
  const schedule=f.act1Outcome?'Decision entered. No further call.':
    called?'Clerk called. Consult the parties or return to the west podium. No decision filed.':
    f.day3Summoned?'Summons served. '+(f.lotDelayed?'Delay noted. ':'')+'Report at the west podium.':
    'Day 3, 18:00. To be heard now, ring for Clerk Swanson at the west podium. No papers required.'
  const caseFile=schedule+(f.act1Outcome?'':f.citizenshipPassed?' Exam hash admissible.':
    f.citizenshipAttempted?' Failed examination. Other evidence accepted.':
    f.citizenshipPaper?' Examination unfinished.':'')
  const session=called?'Floor reserved.':f.vcLockdown?'Public business suspended.':
    sitting(t)==='water'?'Water allocations in session.':
    sitting(t)==='petition'?'Servant petitions in session.':
    t<510?'Next sitting at 08:30.':t<855?'Next sitting at 14:15.':'Public sittings resume at 08:30.'
  const petitions=called||f.vcLockdown?session:!available('councilorMarsh')?'Councilor Marsh unavailable.':
    'Marsh receives petitioners in the west office. The podium bell is for hearings.'
  const pass=f.passRevoked?'Pass revoked. See Stark at the gate.':
    f.citizenshipPassed?'Citizen examination passed. Vault 8 clearance.':s.bag.downtownPass?'Visitor pass only. No citizenship conferred.':'No Downtown pass on file.'
  return {exam,caseFile,session,petitions,pass}
}

function present(m,id){
  return m.actors().some(a=>a.id===id&&!a.dead&&!a.moved&&!a.hostile&&!a.ko&&a.hp!==0)
}
export function readCouncil(m,item){
  if(window.ACTIVE_ZONE_ID!=='vcCouncil'||SERVANTS_ZONES.vcCouncil.mapper!==m||
    state.story.imprisoned||inBattle()||m.hidden(item)||!m.closeTo(item,player))return
  const f=state.story,n=notice(state,id=>present(m,id))
  const title=item.name,quit=['Disconnect.',hide]
  const screen=(text,choices=[])=>show('Council District',title,'',[...choices,quit],
    '<div class="tube">'+text+'</div>','terminal',null,{focus:item})
  const detail=(label,text,docket=false)=>[label,()=>{
    if(docket&&!f.act1Outcome)f.lotInstructions=true
    screen(text,[['Back to index.',index]])
  }]
  const index=()=>screen('PUBLIC INDEX &nbsp; / &nbsp; DAY '+f.day+'<br>'+n.session,[
    detail('Gallery and petitions.','WEST GALLERY<br>08:30–11:00 &nbsp; Water allocations<br>14:15–16:35 &nbsp; Servant petitions<br>'+n.petitions),
    detail('Examination appointments.',n.exam+'<br>ASSISTANT 07:30–12:57 / 13:44–17:11<br>Reader available at all hours.'),
    detail('My docket and entry status.','LOT 09<br>'+n.caseFile+'<br>'+n.pass,true),
    detail('Staff files.',f.chiefServant?'SUPERVISOR COPY<br>Return the signed hours to Labor. Pay records remain sealed.':
      'Restricted to staff. Public forms are in the labor office. A gate pass does not authorize payroll access.')])
  switch(item.councilReader){
    case 'hall':return index()
    case 'office':return screen('CORRESPONDENCE<br>'+n.petitions+'<br>Private submissions sealed.'+
      (f.citizenshipPassed?'<br>Citizen copy available.': '<br>Citizen copy requires a passing certificate.'),
      f.citizenshipPassed?[detail('Read the abridged minutes.','Public hearings are entered in the book by subject. Private submissions are indexed by number only.')]:[])
    case 'parlor':return screen('HOUSE NOTICES<br>Counter 06:30–23:30. Settle at the bar.<br>One party to a stall. Please return the chairs.',[
      detail('Council notices.',n.session+'<br>'+n.petitions),detail('Appointments.',n.exam),detail('Check my docket.',n.caseFile+'<br>'+n.pass,true)])
    case 'house':return screen('KITCHEN<br>Leave the parcel on the table. If he says he ate at the parlor, put his share away. He means peanuts.')
    case 'engineer':return screen('HOUSE CIRCUIT<br>Please stop reporting a knocking in the pipes at six. That one is me. I can hear you knocking back.')
    case 'watch':return screen('DUTY BOARD<br>'+(f.vcLockdown?'Alarm in effect. Report to the post.':'Relief by the long walk. Check both gates.')+
      '<br>'+n.pass+'<br>Personal lockers are under seal.')
  }
}

export function closed(m,s){
  if(s.story.vcLockdown)return 'Counter closed for the alarm.'
  const time=s.clockMin%1440
  if(time<390||time>=1410)return 'Last orders at half past eleven. Back at six thirty.'
  if(!m.actors().some(a=>a.id==='cnHost'&&!a.dead&&!a.hostile&&!a.moved&&!a.ko&&a.hp!==0&&m.atCounter(a,player)))
    return 'Service at the front of the bar when the proprietor returns.'
}
export function councilOptions(m,ctx,book){
  const {id,s,low,skill,say,close,refresh}=ctx
  const f=s.story
  if(s.ending||f.imprisoned||f.vcLockdown)return []
  const done=['Thanks.',close]
  const ask=(label,line)=>[label,()=>say(line,[done])]
  if(id==='cnHost'){
    if(closed(m,s))return []
    const till=book('booth-cnHost',()=>({name:'Citizens’ Parlor',actorKey:'vcCouncil:cnHost',
      barter:45,caps:48,bag:{meatJerky:3,soda:3,beer:2,boxOfNoodles:1}}))
    const serve=(key,label,price)=>[label+'  $'+price,()=>{
      const reason=closed(m,s)
      if(reason||s!==state||s.merchants['booth-cnHost']!==till)return close()
      if(!till.bag[key])return say('You missed the last one. Ask me what’s left.',[done])
      if(s.caps<price)return say('Run a tab? Certainly. Whose signature can you do?',[done])
      const before=s.hp
      s.hp=Math.min(s.maxHP,before+goods[key].heal)
      till.bag[key]--
      s.caps-=price
      till.caps+=price
      refresh()
      say((key==='soda'?'You drain the cold bottle. “Keep the glass off the petitions.”':
        'You finish the jerky. “You’re supposed to chew that.”')+'  $'+price+' paid.'+
        (s.hp>before?' Recovered '+(s.hp-before)+' HP.':''),[done])
    }]
    const discount=skill('barter',45)
    return [serve('soda',low?'Pop.':'Drink a Nuka-Cola.',discount?3:5),
      serve('meatJerky',low?'Meat.':'Eat a strip of jerky.',discount?4:6),
      ['Takeaway and barter.',()=>openBarter21('booth-cnHost',()=>window.runZoneAction('vcCouncil',id)),'','barter'],
      ask(low?'Why all the cups?':'When does it get busy?',sitting(s.clockMin%1440)==='water'?
        'Soon as they finish dividing the water. Everybody comes over here for something stronger.':
        'Try lunch. The clerk in the corner stall reads petitions out loud. Claims the partition makes it private.')]
  }
  if(!['cnExam','cnArchive','cnLegal','cnJunior','cnAccounts'].includes(id)||f.plazaCalled&&!f.act1Outcome)return []
  const t=s.clockMin%1440
  const hours={cnExam:[450,777,824,1031],cnArchive:[486,725,775,1039],cnLegal:[455,729,791,1070],
    cnJunior:[440,741,805,1013],cnAccounts:[448,715,796,1041]}[id]
  if(!(t>=hours[0]&&t<hours[1]||t>=hours[2]&&t<hours[3]))return []
  const n=notice(s,key=>present(m,key))
  if(id==='cnExam')return [ask(low?'Test?':'Can I sit the exam?',n.exam),
    ask('Can I see my appointment?', 'The screen stays on when I go to lunch. It has your line and my hours.'),
    ask(low?'Pass good?':'Does my pass make me a Citizen?',n.pass+' The gate keeps a list. We keep a different list.')]
  if(id==='cnArchive')return [ask('Where can I look up my hearing?',n.caseFile),
    ask('Can I see the originals?', 'I can let you read the index. Last time I lent a man his file, he improved it.')]
  if(id==='cnLegal')return [ask('Can I just watch?',n.session+' Leave the bell alone and take a place in the gallery.'),
    ask('Who takes a petition?',n.petitions),
    ...(!f.act1Outcome?[[low?'Me go now?':'Do I need a petition to get heard?',()=>{
      f.lotInstructions=true
      say(low?'No paper. Ring the bell out west. Swanson waits for your answer. You can go and come back.':
        'For Lot Nine? No. Ring the bell in the west gallery. Swanson calls the parties. You can talk to them, even go out for air. Mind what you agree to on the floor.',[done])
    }]]:[]),
    ...(!f.act1Outcome&&(f.citizenshipPassed||f.citizenshipAttempted)?
      [ask('Where does my score leave me?',f.citizenshipPassed?
        'The stay is on the grant, not the score. Ask Swanson for the floor and put the hash on his lectern.':
        'Mercer closes his book. We keep ours open. Bring your papers to the west gallery or speak to Marsh.')]:[])]
  if(id==='cnJunior')return [ask('Where do the hours go?',f.chiefServant?
    'Your copy goes back to the floor. Mine stays here. The two ought to agree.':
    'Bring your pay slip to the afternoon sitting. Leave the ledger on the shelf.')]
  return [ask('Will my pass do?',n.pass+' You can check your own entry at the exam office.')]
}
