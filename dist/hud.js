'use strict';
function icon(id){
 if(unarmed(id))return '<span class="lootArt unarmed '+id+'" aria-hidden="true"></span>';
 const i=goods[id].cell;
 if(i===undefined)return '<span class="lootArt service" aria-hidden="true"><span><svg><use href="#i-water"/></svg>6 BAR</span></span>';
 return '<span class="lootArt row'+Math.floor(i/3)+'" aria-hidden="true" style="background-position:'+((i%3)*50)+'% center"></span>';
}
function renderVitals(){
 const c=state.combat;
 for(const name of ['hp','ac']){
  const value=state[name]+(name==='ac'?(c?.guard||0):0);
  const out=$('#'+name);out.innerHTML=String(value).padStart(3,'0').split('').map(d=>'<em>'+d+'</em>').join('');
  out.setAttribute('aria-label',(name==='hp'?'Hit points ':'Armor class ')+value);
 }
 $('#hp').className=state.hp<state.maxHP*.25?'low':state.hp<state.maxHP*.5?'warn':'';
 const active=inBattle();
 $('#deck').classList.toggle('fighting',active);
 $('#actionbar').hidden=$('#round').hidden=!active;
 $('#field').classList.toggle('fighting',active);
 $('#pack').title=active?'Inventory (I) · 4 AP':'Inventory (I)';
 $('#markers').inert=active;
 if(!active)return;
 $('#round').classList.toggle('hostile',c.turn!=='player');
 $('#points').innerHTML=Array.from({length:Rules.maxAP},(_,i)=>'<i class="'+(i<c.ap?'lit':'')+'"></i>').join('');
 $('#ap').textContent=c.ap+' AP';
 $('#turn').textContent=c.turn==='player'?'Your turn':'Enemy';
 $('#enemyHP').textContent='Foe '+c.foe.hp+' HP';
 $('#next').disabled=$('#peace').disabled=c.turn!=='player';
}
function renderSlot(){
 const id=handAction(state),attack=unarmed(id),info=goods[id],battle=inBattle();
 const aimed=attack&&battle&&state.combat.aim;
 $('#slotart').innerHTML=icon(id);
 $('#verb').textContent=attack?(aimed?'AIM':labelOf(id).toUpperCase()):info.verb;
 $('#itemname').textContent=attack?'':info.name;
 $('#stack').textContent=info?.heal?'×'+state.bag[id]:'';
 $('#cost').textContent=battle&&(attack||info?.heal)?Rules.price(id,aimed)+' AP':'';
 $('#swap').title='Switch to '+labelOf(handAction(state,1-state.active))+' (B)';
 $('#slot').classList.toggle('aimed',!!aimed);
 $('#slot').title=attack?(battle?'Attack radscorpion. Right-click to aim.':'Start combat (A)'):(info.name+' (U) · '+info.description);
 $('#slot').setAttribute('aria-label',attack?(aimed?'Aim '+labelOf(id):labelOf(id)):info.verb+' '+info.name);
}
function cycleItem(){
 if(!ready||modal.open||!canManage())return;
 startAudio();cycle(state);state.combat.aim=false;renderSlot();audio.play('tick');
}
function useActive(){
 if(!canManage()||modal.open)return;
 const id=handAction(state);
 if(!unarmed(id))return useItem(id);
 if(inBattle())attackTarget();else startCombat();
}
function useItem(id){
 if(!ready||!state.bag[id]||state.ending||!canManage())return;
 startAudio();
 if(inBattle()&&!goods[id].heal)return warn('Use INV to free this hand.');
 const fromPack=modal.open&&modal.classList.contains('inventory');
 if(goods[id].heal){
   if(state.hp<state.maxHP&&!fromPack&&!spend(Rules.price(id)))return;
   const before=state.bag[id],message=consume(state,id);
   if(fromPack)inventory(id);else hide();
   update(message);audio.play(before>state.bag[id]?'pickup':'denied');return;
 }
 hide();
 if(id==='key'){go(state.primed?'console':'pump');return}
 if(id==='wrench'){
   if(!state.key){update('The wheel is locked. Ask the keeper.');audio.play('denied');return}
   go('pump');return
 }
 if(id==='tag'){
    show('Maintenance   /   Stamped brass','Service tag','The tag reads “Rain collector · engage only at 6 bar.”',[['Walk to the pump.',()=>{hide();go('pump')},'gold'],['Put it away.',hide]],'<div class="itemHero">'+icon('tag')+'</div>');return
 }
 if(id==='radio'){
   audio.play('talk');
   const msg=!state.searched?'“Spare wrench is in the drums on the southeast side. There’s a bottle in there too. You can keep it.”':!state.tag?'“Try the service hatch beside the big doors. We used to keep the regulator setting on a tag in there.”':!state.primed?'“Have the keeper’s key? Use that wrench on the red wheel. Steam will cut right through a glove.”':!state.reserve?'“Two small valves together will bring up the rain line. Try two and four.”':'“Station Seven, we’ve got pressure in both lines. Waiting for your dispatch.”';
   show('Channel 7   /   Maintenance','Field radio',msg,[['Sign off.',hide,'gold']],'<div class="itemHero">'+icon('radio')+'</div>');
 }
}
function inspectCache(){
 if(state.searched)return show('Southeast yard','Empty drums','Nothing left but a bottle cap.',[['Leave.',hide]]);
 show('Southeast yard','A mechanic’s cache','Under the canvas you find a wrench, a sealed Nuka-Cola and a Super Stimpak.',[
   ['Take all three.',()=>{if(takeCache(state)){audio.play('pickup');hide();update('Got a wrench, Nuka-Cola and a Super Stimpak.')}},'gold'],['Leave them.',hide]
 ],'<div class="itemHero">'+icon('wrench')+icon('soda')+icon('super')+'</div>');
}
function primeMain(tool){
 if(!prime(state,tool))return;
 hide();audio.play('pump');update(tool?'Main tank ready. You hear a second line.':'Steam leak · −10 HP. Main tank ready.');
}
function character(back=null){
 show('Character   /   Courier','Power armor','',[
   ['Manage equipment'+(inBattle()?' · 4 AP':'')+'.',()=>{hide();openInventory()},'gold'],
   ['Return to yard.',hide]],
 '<div class="readout">HP '+state.hp+'/'+state.maxHP+' · AC '+state.ac+'</div>'+
 '<div class="suits"><figure><canvas width="480" height="850" id="green"></canvas><figcaption>Front</figcaption></figure><figure><canvas width="480" height="850" id="back"></canvas><figcaption>Rear</figcaption></figure></div>'+
 '<div class="sizes" aria-label="Character scale"></div>','compare',back);
 for(const [id,sprite] of [['green',art.light],['back',art.rear[0]]]){
   const g=$('#'+id).getContext('2d');g.imageSmoothingQuality='high';
   const h=id==='back'?787:820,w=h*sprite.width/sprite.height;
   g.drawImage(sprite,(480-w)/2,844-h,w,h);
 }
 for(const [n,label] of [[96,'Small'],[148,'Standard'],[214,'Large']]){
   const b=document.createElement('button');b.textContent=label;b.setAttribute('aria-pressed',armorSize===n);
   b.onclick=()=>{setSize(n);audio.play('tick');for(const v of $('.sizes').children)v.setAttribute('aria-pressed',v===b)};
   $('.sizes').append(b);
 }
}
function paintFace(){
 const g=$('#face').getContext('2d');g.clearRect(0,0,280,260);g.imageSmoothingQuality='high';
 g.drawImage(art.light,182,20,630,585,0,0,280,260);
}
$('#swap').onclick=cycleItem;
$('#slot').onclick=useActive;
$('#slot').oncontextmenu=e=>{e.preventDefault();aimAttack()};
$('#next').onclick=endTurn;
$('#peace').onclick=endCombat;
$('#monitor').onclick=()=>{if(canManage()){startAudio();log()}};
