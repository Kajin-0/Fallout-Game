// The four stand-alone Dry Wells documents keep their original watch.
// Apply these shifts to the regional copy before validation or editing.
import {hex} from '../world.mjs'
import {talk} from './author.mjs'
import {opt,flag,end,leave,yes,no,all,open} from './lines.mjs'
const stop=(hour,kind,col,row,line,dir)=>({at:Math.round(hour*60),kind,cell:[col,row],line,dir})
const round=(hour,line)=>({at:Math.round(hour*60),kind:'patrol',line})

const shifts={
  grease:[
    stop(5,'work',12,16,'“Two turns of the wrench. Wipe it clean. Two turns.”',5),
    stop(8,'work',10,18,'“The pump starts fine — stopping it costs extra.”',4),
    stop(12,'shop',20,14,'“I buy the dented food tins for half price.”',5),
    round(13,'“Want to see what fell off the last freight wagon?”'),
    stop(18,'meal',16,22,'“Save the heel of the loaf for me.”',4),
    stop(20,'home',8,16,'“Don’t let the foreman hear that engine ticking.”',5),
    stop(22,'sleep',9,17,'“What? I’m awake, I’m awake!”',1)],
  pail:[
    stop(5,'work',14,16,'“Is this the clean drinking tap?”',2),
    stop(8,'shop',22,12,'“Those are good grain sacks — turn ’em inside out.”',0),
    stop(11,'meal',18,20,'“Hey, that’s my spot in the water line.”',3),
    stop(14,'work',24,20,'“You only get a fair price once they see you walking away.”',5),
    stop(19,'home',27,18,'“I sleep with my boots tucked under my head.”',0)],
  brass:[
    round(4,'“Check both sides of every wagon axle.”'),
    stop(10,'work',25,32,'“I count freight wheels rolling in and out.”',4),
    stop(14,'meal',28,28,'“Watch that stool — one leg’s busted.”',2),
    stop(15,'work',23,28,'“Give the brahmin drovers room to pass.”',4),
    stop(20,'home',28,32,'“Late-night freight pays its toll in lamp oil.”',3)],
  latch:[
    stop(6,'work',18,11,'“Check the second shelf — and leave that jar alone.”',2),
    stop(13,'meal',22,12,'“Cash register stays shut through dinner. Give me an hour.”',4),
    stop(14,'work',18,11,'“Count your caps right here where I can see ’em.”',2),
    stop(20,'home',20,8,'“Open at six in the morning. Try the fitter if it can’t wait.”',4)],
  pennant:[
    round(5,'“Made two full rounds and we’re still one loaf short.”'),
    stop(11,'meal',19,14,'“‘On the house’ means I’m throwing somebody out the door.”',1),
    round(12,'“Quit propping that security door open.”'),
    stop(21,'work',27,26,'“Graveyard shift — yeah, that joke was funny the first time.”',4),
    stop(23,'sleep',32,12,'“One more hour till relief. Ask the guard on the door.”',1)],
  bobbin:[
    stop(5,'work',23,36,'“Laundry soap stretches farther before the sun’s up.”',5),
    stop(10,'work',16,24,'“The water cistern’s leaving mineral rings again.”',1),
    stop(12,'meal',21,14,'“I brought my own spoon this time.”',5),
    stop(13,'work',23,36,'“One week wearing a shirt, two days scrubbing the salt back out.”',5),
    stop(18,'home',18,36,'“Ever try falling asleep with soaked feet?”',4)],
  heel:[
    stop(6,'work',30,28,'“Three feet down it’s nothing but solid rock.”',5),
    stop(11,'shop',21,12,'“Fair trade — my shovel for a bowl of his stew.”',5),
    stop(13,'work',28,29,'“Nobody pays to straighten the old tombstones.”',1),
    stop(19,'meal',24,14,'“Somebody actually sent me a pie. That’s a first.”',0),
    stop(22,'home',30,12,'“I sleep light — gravedigger’s habit.”',1)],
  crimp:[
    round(6,'“Weigh the crate empty first, always.”'),
    stop(10,'work',31,14,'“Watch that gate latch — it bites.”',1),
    stop(13,'meal',30,20,'“Whatever’s boiling in that kettle, at least it’s hot.”',0),
    round(14,'“Joint stock just means everybody’s got a key to the till.”'),
    stop(19,'home',26,12,'“Bunk comes free with the job.”',4),
    stop(22,'sleep',26,10,'“Is the supply truck here already?”',1)],
  salt:[
    stop(4,'work',8,18,'“Watch the pipe pressure, not the busted dial.”',5),
    stop(9,'work',12,29,'“Workers’ shoulders are cheap; clean pipe is expensive.”',0),
    stop(13,'meal',29,21,'“I sneak a drink straight off the return valve.”',1),
    stop(15,'work',12,26,'“Pipe’s still warm — means there’s a leak somewhere.”',5),
    stop(20,'home',8,32,'“I drew first watch tonight.”',4)]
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
    examine:'A frayed loop of string dangles from one cuff where his shackle used to sit. He keeps touching it.'})
  talk(root,'pump-hand','“Getting up before dawn takes getting used to. Getting up because I choose to takes even more.”',[
    opt('How long have you worked as a pipe fitter?',null,'work'),
    opt('Could you give me a hand with the seal on the water filter?',flag('flange-help'),'brace',no('flange-help')),leave()
  ],{
    work:end('“Seven years. I pretended I couldn’t read a pressure dial just so they’d let me work outside.”'),
    brace:end('“Head downstairs and tap twice on the riser pipe. I’ll brace the heavy flange from up here while you slip the graphite seal in — just warn the clinic ward before the power cuts.”'),
    settled:end('“Foreman paid me full wages at noon. I kept waiting for them to dock half of it back.”')
  },[open(yes('settled'),'settled')])
  // Pay exactly the same bill and cut the same circuit as a skilled repair.
  // The helper replaces the strength to hold the flange, never the parts.
  const options=root.dialogues.controls.nodes.ask.choices
  const fit=options.find(c=>c.next==='on')
  const assist=opt('Tap twice to have Patch brace the pipe. Pay $16, install the seal, and cut the clinic ward supply.',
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
