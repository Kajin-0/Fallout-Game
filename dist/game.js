'use strict';
const modal=$('#modal'),pane=$('#window');
let state={},onExit=null,wantSound=true;
audio.onTrackChange=syncTrack;
function startAudio(){
  if(wantSound&&!audio.enabled&&!audio.setEnabled(true))syncAudio(false);
}
function syncAudio(b){
  wantSound=b;$('#sound').setAttribute('aria-pressed',b);
  $('#sound use').setAttribute('href',b?'#i-volume':'#i-mute');syncTrack();
}
function toggleSound(){syncAudio(audio.setEnabled(!wantSound));if(wantSound)audio.play('ui')}
function toggleGrid(){startAudio();gridOn=!gridOn;placeTargets();field.classList.toggle('mapping',gridOn);$('#grid').setAttribute('aria-pressed',gridOn);audio.play('tick')}
function restart(){
  gridOn=false;field.classList.remove('mapping');$('#grid').setAttribute('aria-pressed',false);
  state={...newLoadout(),key:false,tag:false,primed:false,reserve:false,bars:0,history:[],ending:''};
  hide();resetField();initCombat();update('LOG · Death notice for your badge.');update('“Courier? Over here, by the doors.”');
}
function objective(){
  if(state.combat?.active)return ['Defeat the hostile radscorpion.',''];
  if(state.ending)return ['Delivery complete',''];
  if(!state.key)return ['Talk to the keeper','keeper'];
  if(!state.primed)return ['Prime the pump','pump'];
  if(state.tag&&!state.reserve)return ['Set the reserve or use the terminal','pump'];
  if(state.reserve)return ['Route both tanks at the terminal','console'];
  return ['Choose a water line at the terminal','console'];
}
function update(line){
  if(line){state.history.push(line);$('#event').textContent=line}
  $('#oldline').textContent=state.history.at(-2)||'';
  $('#prior').textContent=state.history.at(-3)||'';
  renderVitals();renderSlot();
  $('#pack i').hidden=!state.key&&!state.tag&&!state.searched&&!state.bag.tail;
}
function hide(){
  onExit=null;if(modal.open)modal.close();hint('');pointer=null;
}
function leave(){if(onExit)onExit();else if(!state.ending)hide()}
function show(eyebrow,title,copy,choices=[],extra='',type='',back=null){
  hint('');pointer=null;
  modal.className='metal '+type;onExit=back;
  pane.innerHTML='<div class="cap"><div><small>'+eyebrow+'</small><h2>'+title+'</h2></div>'+(state.ending?'':'<button class="close" title="Close (Esc)" aria-label="Close"><svg><use href="#i-close"/></svg></button>')+'</div><div class="body">'+(copy?'<p>'+copy+'</p>':'')+extra+'</div><div class="choices"></div>';
  if($('.close'))$('.close').onclick=leave;
  choices.forEach(([label,action,style],i)=>{
    const b=document.createElement('button');b.className=style||'';
    b.innerHTML='<span class="number">'+(i+1)+'</span><span>'+label+'</span>';
    b.onclick=()=>{audio.play('ui');action()};$('.choices').append(b);
  });
  if(!modal.open)modal.showModal();modal.scrollTop=0;
  const first=$('.choices button')||$('.close');if(first)first.focus({preventScroll:true});
}
function interact(id){
  audio.play(id==='keeper'?'talk':'ui');
  ({cache:inspectCache,keeper:talk,pump:inspectPump,hatch:inspectHatch,console:terminal})[id]();
}
function keeper(lines,choices){
  show('Station keeper   /   Pump 07','Mara Voss','',choices,
    '<div class="talkrow"><div class="radio"><canvas id="speaker" width="400" height="440"></canvas></div><p>“'+lines+'”</p></div>','dialogue');
  const g=$('#speaker').getContext('2d');g.translate(400,0);g.scale(-1,1);g.imageSmoothingQuality='high';
  g.drawImage(art.dark,35,-10,801,880,0,0,400,440);
}
function takeKey(){
  state.key=true;state.bag.key=1;hide();audio.play('pickup');update('Got the key. Find the red wheel.');
}
function talk(){
  if(!state.key)keeper('You’re the courier? Good. One tank left. Dry Lake paid for it, but Mercy Clinic just called. Their cistern cracked. Twelve patients, no water. Which line do I open?',[
    ...(state.readNotice?[['You knew I was dead?',talkBadge]]:[]),
    ['Why can’t we split the tank?',talkSplit],
    ['Why let a stranger choose?',talkReason],
    ['Hand me the key. I’ll check the pump.',takeKey,'gold']
  ]);
  else if(state.reserve)keeper('That sound. I grew up hearing it every spring. Both tanks running. Go on, courier. Give them some good news.',[['I’ll use the terminal.',hide]]);
  else keeper('The key fits the pump and the terminal. Prime the red wheel first. Once you pick a line on that green screen, the whole tank goes.',[
    ...(state.readNotice?[["Let’s talk about the death notice.",talkBadge]]:[]),
    ['Tell me about the second gauge.',talkSplit],
    ['Who needs the water more?',talkReason],['I’ll check the yard.',hide]
  ]);
}
function talkBadge(){
  keeper('I know what you’re thinking. I put Mercy down as beneficiary. Everybody on the route does. When my husband died, the ward got a crate of filters. I got the crate.',[
    ['Did you see the body?',()=>keeper('Just his left foot. Somebody had mended that boot with blue thread. My girl does that so she can tell her work from her father’s.',[
      ['I’ll ask her about it.',talk]
    ])],['Back to the water.',talk]
  ]);
}
function talkSplit(){
  keeper(state.reserve?'That old rain tank held after all. One full tank for each line.':'Half a tank won’t push water over either ridge. We used to catch rain in a second tank. The service hatch by the door has the old pressure setting, if you can still read it.',[
    ...(state.key?[]:[['Give me the key. I’ll try it.',takeKey,'gold']]),['Back to the two lines.',talk]
  ]);
}
function talkReason(){
  keeper('My son’s in the clinic. My daughter runs the kitchen at Dry Lake. I’ve been standing here with this key since dawn.',[
    ...(state.key?[]:[['I’ll take the key.',takeKey,'gold']]),['What about splitting the water?',talkSplit],['I need a minute.',hide]
  ]);
}
function inspectHatch(){
  if(state.tag)return show('Station 07   /   Service hatch','Empty clip','A clean rectangle in the rust marks where the service tag hung. The tag is in your pack.',[['Read the tag.',()=>useItem('tag')],['Leave.',hide]]);
  show('Station 07   /   Service hatch','A brass tag','The doors are welded shut. A curled inspection tag hangs inside the little box on the doorframe. Someone scratched a raindrop into the brass.',[
    ['Take the tag.',()=>{state.tag=true;state.bag.tag=1;hide();audio.play('pickup');update('Service tag · Rain tank needs 6 bar.')},'gold'],['Leave it.',hide]
  ]);
}
function inspectPump(){
  if(!state.key)return show('West manifold','Locked handwheel','A brass lock holds the wheel in place. Two gauges sit above it. A water stain runs from the one marked RAIN.',[['Find the keeper.',hide]]);
  if(!state.primed)return show('West manifold','Main pump','The key turns. Steam hisses from the hub. A wrench would keep your hands clear of the leak.',[
    ...(state.bag.wrench?[['Prime with the wrench.',()=>primeMain(true),'gold']]:[]),
    ...(state.hp>10?[[ 'Turn by hand.  −10 HP',()=>primeMain(false),state.bag.wrench?'':'gold']]:[['Too hurt. Check your supplies.',hide]]),
    ['Step away.',hide]
  ],'<div class="itemHero">'+icon('key')+(state.bag.wrench?icon('wrench'):'')+'</div>');
  if(state.reserve)return show('West manifold','Both tanks ready','The two needles hold steady. The water is ready to send.',[['Leave the pump.',hide]]);
  if(!state.tag)return show('West manifold','Rain tank','A faded label under the second gauge reads “REGULATOR SETPOINT — SEE SERVICE TAG.” There’s a small hatch beside the station doors.',[['Leave the pump.',hide]]);
  regulator();
}
function regulator(){
  show('West manifold   /   Rain tank','Reserve regulator','Each open valve adds its marked pressure. Match the service tag, then engage the pump.',[
    ['Engage reserve pump.',()=>{
      if(state.bars!==6){audio.play('denied');$('#regmsg').textContent=state.bars<6?'Pressure too low. Open another valve.':'Pressure too high. Close a valve.';return}
      state.reserve=true;hide();audio.play('power');update('Rain tank full. Both lines ready.')
    },'gold'],['Leave the settings here.',hide]
  ],'<div id="meter" class="tube"></div><div class="valves"></div><p id="regmsg" role="status">Service tag · 6 bar</p>');
  [1,2,4,8].forEach(n=>{
    const b=document.createElement('button');b.textContent='+'+n+' bar';b.onclick=()=>{state.bars^=n;audio.play('tick');$('#regmsg').textContent='Service tag · 6 bar';sync()};$('.valves').append(b);
  });
  function sync(){
    [...$('.valves').children].forEach((b,i)=>{b.setAttribute('aria-pressed',!!(state.bars&(1<<i)))});
    $('#meter').textContent='PRESSURE   '+state.bars+' / 6 BAR';
  }sync()
}
const endings={
  town:['Dry Lake','Keep the contract','The kitchen bell rings at Dry Lake for the first time in three days. At Mercy, twelve beds go onto a truck headed west. Voss folds the dispatch slip into a little square and puts it in her pocket.'],
  clinic:['Mercy Clinic','Break the seal','The surgeon washes her hands under running water. Dry Lake’s cook puts away the soup pots and tears up your contract. At dusk a boy calls the station and asks to speak to his mother.'],
  both:['Both lines','A second spring','Two pipes shudder under the yard. Dry Lake opens its kitchen. At Mercy, a nurse holds the receiver under a running tap so Voss can hear it. She listens until the line goes quiet.']
};
function terminal(){
  if(!state.primed)return show('East console   /   Station 07','Dispatch terminal','',[['Disconnect.',hide]],'<div class="tube">NO FLOW<br>'+(state.key?'Prime the main pump at the red wheel.':'Operator key required. See station keeper.')+'</div>');
  const opts=state.reserve?[['Send a full tank to each line.',()=>confirmRoute('both'),'gold']]:[];
  show('East console   /   Station 07','Water dispatch','',[...opts,
    ['Honor the Dry Lake contract.',()=>confirmRoute('town')],
    ['Divert water to Mercy Clinic.',()=>confirmRoute('clinic')],
    ['Read the death notice.',()=>readNotice(terminal)],
    ['Disconnect and inspect the yard.',hide]
  ],'<div class="tube">MAIN TANK &nbsp; FULL<br>RAIN TANK &nbsp; '+(state.reserve?'FULL':'OFFLINE')+'<br><br>'+(!state.reserve?'One line available.':'Two lines available.')+'</div>');
}
function confirmRoute(id){
  const cost={town:'Mercy Clinic will have to evacuate.',clinic:'Dry Lake will have to close its kitchen.',both:'The rain tank will supply Mercy Clinic. The main tank goes to Dry Lake.'};
  show('Final dispatch',endings[id][0],cost[id]+' This ends the shift.',[
    ['Open the line'+(id==='both'?'s':'')+'.',()=>finish(id),'gold'],['Reconsider.',terminal]
  ],'','',terminal);
}
function finish(id){
  state.ending=id;update('Water sent to '+endings[id][0]+'.');audio.play('pump');audio.play('end');
  let found=[id];try{const saved=JSON.parse(localStorage.getItem('lastdraw.endings')||'[]');found=[...new Set([...found,...saved.filter(v=>Object.hasOwn(endings,v))])];localStorage.setItem('lastdraw.endings',JSON.stringify(found))}catch{}
  const v=ProofOfLife.begin(state);
  ProofOfLife.save(v);
  const report=()=>show('Water dispatched   /   '+endings[id][0],endings[id][1],endings[id][2],[
    ['Meet the claims rider.',()=>claimScene(v,report),'gold'],['Play again.',restart]],
    '<div class="outcome">'+found.length+' of 3 water outcomes found</div>','ending',()=>{});
  report();
}
function log(){
 const entries=state.history.slice().reverse();
 const last=ProofOfLife.read();
 show('Station 07   /   Field log','Last Draw','',[
   ['Read your death notice.',()=>readNotice(log)],
   ...(last?[[last.filing?'Last filing.':'Resume the claims interview.',()=>claimScene(last,log)]]:[]),
   ['Return to yard.',hide,'gold']],'<div class="tube">'+objective()[0]+'</div>'+entries.map(x=>'<p class="note">'+x+'</p>').join('')+(state.key?'<p class="note">Dry Lake paid for the tank. Mercy Clinic has twelve patients and a cracked cistern.</p>':''));
}
function syncTrack(){
  const line=$('#track');
  if(line)line.textContent=!wantSound?'Sound off':audio.trackReady?'Playing · Gold Slouch (Redding)':audio.music?'Tuning receiver…':'Station ambience';
}
function menu(){
  show('Last Draw   /   Pump Station 07','Field menu','',[['Resume.',hide,'gold'],['Character sheet.',()=>character(menu)],['Sound effects.',()=>audio.openEffects(menu)],['Restart shift.',()=>show('Last Draw','Restart shift?','This clears the current trip. Discovered endings stay on this device.',[['Restart.',restart,'gold'],['Cancel.',menu]],'','',menu)]],
  '<p>Click to walk or interact. Right-click to examine. Drag to pan. MAP shows the grid. LOG tracks your objective.</p>'+
  '<p class="sub">The radscorpion attacks within five hexes. Click it to approach and strike. Leave item 1 empty to punch or item 2 empty to kick. Right-click the attack panel or press D to cycle techniques. With the crosshair lit, click the scorpion to pick a body part. Right-click the ground to switch cursors. Drag gear between your pack and either hand. Right-click the remains to search. Each unused AP adds 1 AC for the enemy turn.</p>'+
  '<div class="keys">B · Swap &nbsp; A · Combat &nbsp; U · Use<br>Space · End turn &nbsp; D · Cycle attack<br>I · Inventory &nbsp; C · Character<br>G · Map &nbsp; L · Log &nbsp; M · Sound</div><p class="sub" id="track" role="status"></p>');
  syncTrack();
}
modal.addEventListener('cancel',e=>{e.preventDefault();leave()});
modal.onclick=e=>{if(e.target===modal&&!state.ending){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)leave()}};
$('#grid').onclick=toggleGrid;$('#sound').onclick=toggleSound;
for(const [id,fn] of Object.entries({pack:openInventory,log,menu,suit:()=>character()})){
  $('#'+id).onclick=()=>{if(ready&&(id==='menu'||canManage())){startAudio();audio.play('ui');fn()}};
}
// Chromium can switch :focus-visible on as Space is pressed after a click.
// Reserve native activation for controls reached by deliberate Tab navigation.
let tabFocus=false;
window.addEventListener('pointerdown',()=>{tabFocus=false},true);
window.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||!ready)return;
 const k=e.key.toLowerCase();
 if(k==='tab'){tabFocus=true;return}
 if(!modal.open&&inBattle()&&(k===' '||k==='enter')&&!(tabFocus&&e.target.matches('button'))){
   e.preventDefault();
   if(!e.repeat){if(k===' ')endTurn();else endCombat()}
   return
 }
 if(e.repeat)return;
 if(k==='m'){toggleSound();return}
 if(modal.open){if(/^[1-9]$/.test(k))$('.choices').children[Number(k)-1]?.click();return}
 if(k==='escape'){e.preventDefault();menu();return}
 if(k==='g')toggleGrid();
 if(k==='a'){startCombat();return}
 if(k==='d'){aimAttack();return}
 const b={l:'log',i:'pack',c:'suit',u:'slot',b:'swap',q:'swap'}[k];if(b)$('#'+b).click();
});
boot().catch(e=>startupProblem(e));
