import {narrow,low,flat,light,roof,look,door,use,talk,node,opt,leave,yes,no,flag,stock} from '../author.mjs'
import {ward,cool,reserve,stage,result,all,any,open,claim,end,workSite,settled} from '../settlement.mjs'

function lessons(root){
  const quiet=result('school','dark'),sold=result('school','tickets'),off=result('school','switches')
  root.quests.school={title:'The Second Opinion',summary:'Three patients split the bill for one operation. They’ve been doing it for twelve years.',
    goals:[
      {text:'Ask the patient beside the pin tray a new question.',done:yes('q-question')},
      {text:'Restart the examination at the red desk. Listen to the next admission.',done:yes('q-repeat')},
      {text:'Ask the other two beds to share a circuit.',done:all(yes('q-salt'),yes('q-kid'))},
      {text:'Hear their vote and decide at the red desk.',done:stage('school','done')}],
    endings:{dark:'Two to one. The classroom stayed dark. There’s no other surgical school within a week’s walk.',
      tickets:'Lessons resumed. The porter sells visiting hours with a choice of beds.',
      switches:'Each bed got a switch. Sella has taken a truck south for a ventilator. The ward takes no living patients.'}}
  const voted=[open(quiet,'off'),open(off,'self'),open(sold,'visits')]
  const quietRoom=end('There’s a stud in the leather where somebody put a hand through it. The hole is stitched shut.')
  const pull=end('Two pillows lie flat. The third has its light on. You wait for permission before going any closer.')
  const bill=end('An hour of conversation, extra for a family resemblance. The man who swore is learning to apologize.')
  const beds={off:quietRoom,self:pull,visits:bill}
  talk(root,'q-first','There’s a zip down the middle of the dummy. “Hey. You with the pin. Bottom of my foot, please. The bloody thing’s been itching twelve years.”',[
    opt('Set the pin against the leather.',flag('q-pin'),'pin'),
    opt('Stay for the exams. Ask about the first thing he stole. Three days.',workSite('school',3,{set:{'q-question':true}}),'answer',stage('school','new')),
    leave()],{...beds,
    pin:end('Three beds down, a woman cries out. The man under your hand laughs without moving his jaw.'),
    answer:end('“My mother’s silver knife. Why? You going to call her?” A piece of his voice is coming out of two other heads. The exam desk has a red reset stud.'),
    again:end('“A silver knife. Get that thing out of my foot.” He hasn’t heard the question yet. “Put the three of us on. I want to hear what they want.”'),
    before:end('“Hey. You with the pin.” A ring of scars runs around the left ankle.')},[
      ...voted,open(yes('q-repeat'),'again'),open(yes('q-question'),'before')])
  for(const [id,ask,reply] of [
    ['salt','“When they finish with the liver it starts again. They never make the same mistake twice. Except the one about me wanting to go through it.”','“Yes. I’d like to tell him to his face.”'],
    ['kid','“I died up there in the light. Everything I’ve seen since has been a view of a ceiling.”','“Put me on. But I want a say.”']
  ]){
    talk(root,'q-'+id,ask,[
      opt('Can I put you on the same line?',flag('q-'+id),'agree',yes('q-repeat')),leave()],{...beds,agree:end(reply)},voted)
  }
  const decide=(how,xp,more)=>settled('school',how,xp,{set:{'q-finish':true,'q-dark':how==='dark'},...more})
  talk(root,'q-restart','The instructor’s screen wants a clean admission. There have been 4,117 clean admissions and no discharges.',[
    opt('Load last night’s admission.',flag('q-repeat'),'knife',yes('q-question')),
    leave('Try the bed with the tray.')],{...beds,
    knife:end('“My mother’s silver knife.” You haven’t asked yet. He wants the other two on the circuit. Ask them.'),
    vote:node('“I say turn it off.” “Off.” The third voice takes a long time. “Will I still be able to hear the other two?” Nobody will promise. He votes to stay.',
      opt('Honor the vote. Shut the school down.',decide('dark',98),'dark'),
      opt('Wire a switch to each bed. Take power from the ventilator.',decide('switches',106),'spare'),
      opt('Let the porter sell visiting hours. $65.',decide('tickets',36,{caps:65}),'paid'),
      leave('Come back later.')),
    dark:end('Nobody speaks. In the room above you a chair scrapes the floor.'),
    spare:end('One bed goes quiet, then the next. The last one asks if anybody knows a card game.'),
    paid:end('The porter counts your cut twice. Sella turns back to the table. The patient begins to swear.')},
    [...voted,open(all(yes('q-salt'),yes('q-kid')),'vote')])
  talk(root,'q-sella','The trainee has made the first cut with her coat still on. “Tell the porter I’m sick. Tell him it’s my spleen. He’ll like that.”',[
    opt('Why wear a coat?',null,'outside'),leave()],{
    outside:end('“One more pass and I can take a spleen out. Last time he told me I’d done it better the time before.”'),
    off:end('“There’s a man in my valley I was going to operate on. I’ll have to find someone who can teach me.”'),
    self:end('A little card on the desk gives the sizes of two ventilators. Neither will fit her bag.'),
    visits:end('“Have you got a patient with a nicer disposition?” The woman at the foot of the bed looks embarrassed even as she asks.')},voted)
}
export function school(root,reg){
  lessons(root)
  const b=ward(root,reg,'gecko','school','The teaching theatre · observation floor',2336,1392,-1)
  Object.assign(b.m,{outage:'q-dark',indoor:true})
  b.wear(71,(u,v)=>v<7||v>14?'green':v===10?'cement':'pavers')
  b.wall('back',-6,5,'u',['rivets','rivets','lab-control','rivets','rivets','plating'])
  b.wall('foot',-3,9.3,'u',['safety-u',2,'safety-u',2,'safety-u'])
  const office=b.room('lobby',-7,13,6,4,{style:'tin',name:'Admissions',floor:'cement',roof:'mesh-roof',
    plan:{back:['scrap',door('frame','Admissions'),'scrap']}})
  office.list([
    ['vent','chimney',.97,3,roof()],['seat','lounge-seat',4.68,3.09,low],
    ['cash','locker',1.23,2.78,stock('Visiting money','A bent spoon under the tray. It’s the price of an hour.',{caps:3})],
    ['wall','porch-mat',2.12,1.03,{...flat,...light()}]
  ])
  for(const [j,k] of ['first','salt','kid'].entries()){
    const u=-1.8+j*4.62
    b.on(k,'exam-bench',u,7.54,{...low,landmark:['Pin tray','Bed 2','Bed 3'][j],...cool(190),
      ...use(['Bed with the pin tray','Second patient','Third patient'][j],'A seam up one side of the throat.','q-'+k,'Listen to')})
    b.on(k+'-cold','clean-desk',u+1.21,6.41,narrow)
    b.on(k+'-lamp','overhead',u,7.53,{...flat,offset:[0,-111]})
    b.on(k+'-bin','steri-bin',u-1.29,6.87,narrow)
  }
  b.lay([
    ['master','relay-front',2.9,12.62,{...narrow,...reserve(207),landmark:'Exams',
      ...use('Red desk','Again. Again. Again. Each line dated the same night.','q-restart','Read')}],
    ['vent','control-bed',5.71,12.73,{...low,...cool(229),...look('Ventilator','A braided lead runs into the operating table.')}],
    ['step','sheet-stairs',-8,11.46,flat],['rail','empty-pew-u',2.6,15.28,low],
    ['school','empty-pew-u',6.29,15.28,low],['coat','blanket',.25,14.21,flat]
  ])
  b.spawn(-5.21,10.66)
  b.at('q-sella','Sella','Third-year surgical student','Vest',.62,11.47,'q-sella',{dir:4})
  b.resident('q-pear','Pear','Visitor','Skirt',-4.81,9.27,'“My father never swore in the house. I come here just to hear him do it.”',{dir:1})
  b.resident('q-keeper','Window','Door porter','Peasant',-4.92,14.57,'“You want an hour, pay for an hour. Nobody dies on the half anymore.”',{appearance:'A'})
  return b
}
