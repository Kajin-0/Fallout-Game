// The four stand-alone Dry Wells documents keep their original watch.
// Apply these shifts to the regional copy before validation or editing.
import {hex} from '../world.mjs'
import {talk} from './author.mjs'
import {opt,flag,end,leave,yes,no,all,open} from './lines.mjs'
const stop=(hour,kind,col,row,line,dir)=>({at:Math.round(hour*60),kind,cell:[col,row],line,dir})
const round=(hour,line)=>({at:Math.round(hour*60),kind:'patrol',line})

const shifts={
  grease:[
    stop(5,'work',12,16,'“Two turns. Wipe it. Two turns.”',5),
    stop(8,'work',10,18,'“It starts. Stopping’s extra.”',4),
    stop(12,'shop',20,14,'“I get the dented tins for half.”',5),
    round(13,'“Want to see what fell off the last wagon?”'),
    stop(18,'meal',16,22,'“Leave the heel for me.”',4),
    stop(20,'home',8,16,'“Don’t let the boss hear that tick.”',5),
    stop(22,'sleep',9,17,'“What? I’m up. I’m up.”',1)],
  pail:[
    stop(5,'work',14,16,'“This the drinking tap?”',2),
    stop(8,'shop',22,12,'“Those are good bags. Turn them inside out.”',0),
    stop(11,'meal',18,20,'“That’s my place in line.”',3),
    stop(14,'work',24,20,'“Best price is when they see you walking away.”',5),
    stop(19,'home',27,18,'“I sleep with my boots under my head.”',0)],
  brass:[
    round(4,'“Check both sides of the axle.”'),
    stop(10,'work',25,32,'“I count wheels going in and out.”',4),
    stop(14,'meal',28,28,'“Mind the stool. Leg’s gone.”',2),
    stop(15,'work',23,28,'“Give the drovers room.”',4),
    stop(20,'home',28,32,'“Late freight pays in lamp oil.”',3)],
  latch:[
    stop(6,'work',18,11,'“Second shelf. Leave the jar.”',2),
    stop(13,'meal',22,12,'“Till stays shut through dinner. Give me an hour.”',4),
    stop(14,'work',18,11,'“Count it here, while I can see.”',2),
    stop(20,'home',20,8,'“Six in the morning. Try the fitter if it can’t wait.”',4)],
  pennant:[
    round(5,'“Been round twice. Still one loaf short.”'),
    stop(11,'meal',19,14,'“On the house means I throw somebody out.”',1),
    round(12,'“Don’t prop that door.”'),
    stop(21,'work',27,26,'“Graveyard shift. Funny the first time.”',4),
    stop(23,'sleep',32,12,'“One more hour. Ask the man on the door.”',1)],
  bobbin:[
    stop(5,'work',23,36,'“Soap goes further before the sun comes up.”',5),
    stop(10,'work',16,24,'“Cistern’s leaving rings again.”',1),
    stop(12,'meal',21,14,'“I brought my own spoon.”',5),
    stop(13,'work',23,36,'“One week in a shirt. Two days getting the week out.”',5),
    stop(18,'home',18,36,'“Ever try to fall asleep with wet feet?”',4)],
  heel:[
    stop(6,'work',30,28,'“Three feet down it’s all rock.”',5),
    stop(11,'shop',21,12,'“Got a fair trade. My shovel for his stew.”',5),
    stop(13,'work',28,29,'“Nobody pays to have the old stones set straight.”',1),
    stop(19,'meal',24,14,'“Somebody sent me a pie. That’s new.”',0),
    stop(22,'home',30,12,'“I sleep light. Professional habit.”',1)],
  crimp:[
    round(6,'“Weigh it empty first.”'),
    stop(10,'work',31,14,'“Mind the latch. It bites.”',1),
    stop(13,'meal',30,20,'“Whatever’s in that kettle, it’s hot.”',0),
    round(14,'“Joint stock means everybody’s got a key.”'),
    stop(19,'home',26,12,'“Bunk’s free with the job.”',4),
    stop(22,'sleep',26,10,'“The truck here already?”',1)],
  salt:[
    stop(4,'work',8,18,'“Watch the pipe, not the dial.”',5),
    stop(9,'work',12,29,'“Shoulders are cheap. Pipe’s dear.”',0),
    stop(13,'meal',29,21,'“I get a drink off the return.”',1),
    stop(15,'work',12,26,'“Still warm. That means a leak somewhere.”',5),
    stop(20,'home',8,32,'“I’ve got first watch.”',4)]
}
const close=[
  ['socket','grease'],['latch','pail'],['brass','tithe'],['trace','lark'],
  ['flint','rusk'],['pennant','heel'],['cork','knot'],['bobbin','fern'],['tin','blue'],
  ['gauge','salt'],['crimp','fork'],['key','elm'],['crow','glass'],['wheel','reader']
]
function fitter(root,works){
  const {x,y}=hex(works,11,22)
  works.actors.push({id:'dw-patch',name:'Patch',role:'Relief fitter',skin:'Jacket',appearance:'B',
    dir:4,x,y,ai:'idle',faction:'crew',hp:19,dialogue:'pump-hand',when:yes('wheel-fitter'),
    examine:'A loop of string hangs from one cuff. He keeps touching it.'})
  talk(root,'pump-hand','“Getting up in the dark takes some getting used to. Getting up when I please takes more.”',[
    opt('How long have you been a fitter?',null,'work'),
    opt('Give me a hand with the seal?',flag('flange-help'),'brace',no('flange-help')),leave()
  ],{
    work:end('“Seven years. Told them I couldn’t read a dial so I’d get to work outside.”'),
    brace:end('“Downstairs, tap twice on the riser. I’ll brace the pipe up here. You slip the seal in. Tell the ward what goes off.”'),
    settled:end('“Paid me at noon. I kept waiting for them to take something out.”')
  },[open(yes('settled'),'settled')])
  // Pay exactly the same bill and cut the same circuit as a skilled repair.
  // The helper replaces the strength to hold the flange, never the parts.
  const options=root.dialogues.controls.nodes.ask.choices
  const fit=options.find(c=>c.next==='on')
  const assist=opt('Tap twice. Have Patch brace the pipe. Pay $16 and cut the ward supply.',
    structuredClone(fit.apply),'on',all(yes('flange-help'),yes('wheel-fitter'),{not:{dead:'dw-patch'}}))
  options.splice(1,0,assist)
}
export function wells(root){
  fitter(root,root.maps.find(m=>m.id==='works'))
  for(const m of root.maps){
    const find=id=>m.actors?.find(a=>a.id==='dw-'+id)
    for(const [key,list] of Object.entries(shifts)){
      const a=find(key)
      if(!a)continue
      a.shifts=structuredClone(list)
      for(const row of list)if(row.kind==='sleep'){
        const {x,y}=hex(m,...row.cell)
        m.objects.push({id:'cot-'+key,proto:'bedroll',x,y,solid:false,sight:false,
          label:'Rolled blankets',examine:'A spare pair of socks serves for a pillow.'})
      }
    }
    for(const [a,b] of close)if(find(a)&&find(b)){
      ;(find(a).friends??=[]).push('dw-'+b)
      ;(find(b).friends??=[]).push('dw-'+a)
    }
    if(find('brass'))find('brass').patrol=[[24,32],[20,28],[25,22],[27,26]]
    if(find('socket'))m.watchIds=['dw-brass']
    if(find('flint'))m.watchIds=['dw-pennant','dw-knot']
    if(find('glass'))m.watchIds=['dw-elm','dw-crow']
  }
}
