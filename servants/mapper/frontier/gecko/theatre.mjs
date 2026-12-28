import {narrow,low,flat,light,roof,look,door,use,talk,node,opt,leave,yes,no,flag,stock} from '../author.mjs'
import {ward,cool,reserve,stage,result,all,any,open,claim,end,workSite,settled} from '../settlement.mjs'

function lessons(root){
  const quiet=result('school','dark'),sold=result('school','tickets'),off=result('school','switches')
  root.quests.school={title:'The Second Opinion',summary:'Three conscious minds are wired into the surgical theatre’s training dummies, reliving the same operation on loop for twelve years.',
    goals:[
      {text:'Ask the first patient beside the pin tray a question that isn’t in the training script.',done:yes('q-question')},
      {text:'Restart the surgical examination at the red instructor’s desk and listen to the next loop.',done:yes('q-repeat')},
      {text:'Ask the other two surgical beds if they want to share one intercom circuit.',done:all(yes('q-salt'),yes('q-kid'))},
      {text:'Hear all three patients vote at the red desk, then decide the theatre’s fate.',done:stage('school','done')}],
    endings:{dark:'Two to one for silence. You shut the teaching theatre down for good — leaving no surgical school within a week’s walk.',
      tickets:'You kept the surgical loops running while the porter sells paid visiting hours with a choice of talking beds.',
      switches:'You wired an individual cutoff switch to each bed using the ventilator’s power. Sella drove south to hunt for a replacement, and the ward admits no living patients.'}}
  const voted=[open(quiet,'off'),open(off,'self'),open(sold,'visits')]
  const quietRoom=end('A brass stud marks where someone once punched straight through the dummy’s leather chest; the tear is stitched shut, and the bed lies silent.')
  const pull=end('Two pillows lie flat and dark. The third bed’s indicator light glows softly, and you wait for permission before stepping closer.')
  const bill=end('An hour of paid conversation — extra if you look like a relative. The patient who used to curse at trainees is learning to apologize.')
  const beds={off:quietRoom,self:pull,visits:bill}
  talk(root,'q-first','A heavy zipper runs down the middle of the leather training dummy. “Hey — you holding the pin. Scratch the bottom of my foot, would you? The damn thing’s been itching for twelve years.”',[
    opt('Set the pin against the dummy’s leather foot.',flag('q-pin'),'pin'),
    opt('Stay through the exam loop and ask about the first thing he stole. (Three days)',workSite('school',3,{set:{'q-question':true}}),'answer',stage('school','new')),
    leave()],{...beds,
    pin:end('Three beds down, a woman cries out in pain — while the man under your hand laughs without moving his jaw.'),
    answer:end('“My mother’s silver knife. Why, you gonna call her?” Fragments of his voice echo out of the other two dummies’ speakers. The red instructor’s desk has a reset stud.'),
    again:end('“A silver knife — now get that damn pin out of my foot.” He answered before you even asked. “Wire all three of us onto the same circuit. I want to hear what the others want.”'),
    before:end('“Hey — you with the pin.” A neat ring of old surgical scars circles the dummy’s left ankle.')},[
      ...voted,open(yes('q-repeat'),'again'),open(yes('q-question'),'before')])
  for(const [id,ask,reply] of [
    ['salt','“The second they finish sewing up my liver, the whole lesson starts over. These trainees never make the same mistake twice — except assuming I want to lie through it again.”','“Yes — wire us together. I’d like to tell him off to his face.”'],
    ['kid','“I died up there under the theatre lights. Everything I’ve seen since has been this same cracked ceiling.”','“Put me on the circuit, sure — just make sure I get a vote too.”']
  ]){
    talk(root,'q-'+id,ask,[
      opt('Can I wire you onto the same line with the other beds?',flag('q-'+id),'agree',yes('q-repeat')),leave()],{...beds,agree:end(reply)},voted)
  }
  const decide=(how,xp,more)=>settled('school',how,xp,{set:{'q-finish':true,'q-dark':how==='dark'},...more})
  talk(root,'q-restart','The red instructor’s console waits for a clean admission log. The counter reads 4,117 clean admissions — and zero discharges.',[
    opt('Load last night’s admission tape and restart the loop.',flag('q-repeat'),'knife',yes('q-question')),
    leave('Check the first bed beside the pin tray.')],{...beds,
    knife:end('“My mother’s silver knife.” The voice answers before you even speak — the loop kept your question. He wants all three beds wired onto one circuit; go ask the other two.'),
    vote:node('“I vote turn it off.” “Off,” says the second. The third voice hesitates a long moment. “If I stay on, will I still be able to hear the other two?” Nobody can promise that — so he votes to stay awake.',
      opt('Honor the two-to-one vote. Shut the surgical school down for good.',decide('dark',98),'dark'),
      opt('Wire a switch to each bed so they choose for themselves, using the ventilator’s power.',decide('switches',106),'spare'),
      opt('Keep the loop running and let the porter sell visiting hours. ($65 cut)',decide('tickets',36,{caps:65}),'paid'),
      leave('Step away and think it over.')),
    dark:end('The speakers click dead, and nobody speaks again. Somewhere in the observation room above, a chair scrapes back across the floor.'),
    spare:end('One bed clicks silent, then the second follows. After a quiet pause, the third voice asks if anybody in the room knows a card game.'),
    paid:end('The door porter counts out your sixty-five caps twice. Sella turns back to the operating table, and the patient on Bed One starts swearing all over again.')},
    [...voted,open(all(yes('q-salt'),yes('q-kid')),'vote')])
  talk(root,'q-sella','The surgical trainee has already made her first incision without even taking her coat off. “Tell the porter I’m sick. Tell him it’s my spleen — he’ll appreciate the irony.”',[
    opt('Why are you operating with your coat still on?',null,'outside'),leave()],{
    outside:end('“One more clean pass and I’m cleared to remove a spleen. Last time, the dummy told me I’d cut it cleaner the day before.”'),
    off:end('“There’s a farmer back in my valley who needs surgery. Guess I’ll have to find somebody else who can teach me.”'),
    self:end('A scribbled note card on the desk lists measurements for two salvaged ventilators. Neither one will fit in her pack.'),
    visits:end('“Don’t suppose you’ve got a patient with a nicer disposition?” The paying visitor at the foot of the bed looks embarrassed even asking.')},voted)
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
    ['cash','locker',1.23,2.78,stock('Visiting money','A bent spoon sits under the cash tray — the going price for a one-hour visit.',{caps:3})],
    ['wall','porch-mat',2.12,1.03,{...flat,...light()}]
  ])
  for(const [j,k] of ['first','salt','kid'].entries()){
    const u=-1.8+j*4.62
    b.on(k,'exam-bench',u,7.54,{...low,landmark:['Pin tray','Bed 2','Bed 3'][j],...cool(190),
      ...use(['Bed with the pin tray','Second patient','Third patient'][j],'A neat stitched seam runs up one side of the dummy’s throat.','q-'+k,'Listen to')})
    b.on(k+'-cold','clean-desk',u+1.21,6.41,narrow)
    b.on(k+'-lamp','overhead',u,7.53,{...flat,offset:[0,-111]})
    b.on(k+'-bin','steri-bin',u-1.29,6.87,narrow)
  }
  b.lay([
    ['master','relay-front',2.9,12.62,{...narrow,...reserve(207),landmark:'Exams',
      ...use('Red desk','“Again. Again. Again.” Every admission line on the log is stamped with the exact same night.','q-restart','Read')}],
    ['vent','control-bed',5.71,12.73,{...low,...cool(229),...look('Ventilator','A braided power cable runs directly from the ventilator into the operating table.')}],
    ['step','sheet-stairs',-8,11.46,flat],['rail','empty-pew-u',2.6,15.28,low],
    ['school','empty-pew-u',6.29,15.28,low],['coat','blanket',.25,14.21,flat]
  ])
  b.spawn(-5.21,10.66)
  b.at('q-sella','Sella','Third-year surgical student','Vest',.62,11.47,'q-sella',{dir:4})
  b.resident('q-pear','Pear','Visitor','Skirt',-4.81,9.27,'“My father never once swore under our roof. I pay to come in here just to hear him do it.”',{dir:1})
  b.resident('q-keeper','Window','Door porter','Peasant',-4.92,14.57,'“You want a full hour with a bed, pay for a full hour. Nobody dies on the half-hour anymore.”',{appearance:'A'})
  return b
}
