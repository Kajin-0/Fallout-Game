'use strict';
function icon(id){
 const i=goods[id].cell;
 if(i===undefined)return '<span class="lootArt service" aria-hidden="true"><span><svg><use href="#i-water"/></svg>6 BAR</span></span>';
 return '<span class="lootArt row'+Math.floor(i/3)+'" aria-hidden="true" style="background-position:'+((i%3)*50)+'% center"></span>';
}
function renderVitals(){
 for(const name of ['hp','ac']){
  const out=$('#'+name);out.innerHTML=String(state[name]).padStart(3,'0').split('').map(d=>'<em>'+d+'</em>').join('');
  out.setAttribute('aria-label',(name==='hp'?'Hit points ':'Armor class ')+state[name]);
 }
}
function renderSlot(){
 const id=state.held,info=goods[id];$('#slotart').innerHTML=icon(id);
 $('#verb').textContent=info.verb;$('#itemname').textContent=info.name;
 const swap=$('#swap');swap.disabled=state.held===state.spare;
 swap.title=swap.disabled?'Put another item in hand from INV.':'Swap to '+goods[state.spare].name+' (Q)';
 $('#stack').textContent=info.heal?'×'+state.bag[id]:'';
 $('#slot').title=info.name+' (U) · '+info.description;
 $('#slot').setAttribute('aria-label',info.verb+' '+info.name);
}
function cycleItem(){if(!ready||modal.open)return;startAudio();cycle(state);renderSlot();audio.play('tick')}
function inventory(selection){
 const active=typeof selection==='string'&&state.bag[selection]?selection:state.held;
 const a=goods[active];const keyList=order(state);
 const list=keyList.map(id=>'<button data-loot="'+id+'" aria-pressed="'+(id===active)+'">'+icon(id)+'<span>'+goods[id].name+'</span><small>×'+state.bag[id]+'</small></button>').join('');
 const details='<div class="detail">'+icon(active)+'<div><small>'+a.kind+'</small><h3>'+a.name+'</h3><p>'+a.description+'</p></div></div>';
 show('Courier   /   '+keyList.length+' item types','Inventory','',[
    [a.verb[0]+a.verb.slice(1).toLowerCase()+' '+a.name+'.',()=>useItem(active),'gold'],
    [active===state.held?'Keep in hand.':'Put in hand.',()=>{equip(state,active);renderSlot();hide();audio.play('select')}],
    ['Close inventory.',hide]
 ],'<div class="bag"><div class="lootList">'+list+'</div>'+details+'</div>','inventory');
 for(const btn of document.querySelectorAll('[data-loot]'))btn.onclick=()=>{audio.play('tick');inventory(btn.dataset.loot);$('[data-loot="'+btn.dataset.loot+'"]').focus({preventScroll:true})};
}
function useItem(id){
 if(!ready||!state.bag[id]||state.ending)return;
 startAudio();
 hide();
 if(goods[id].heal){
   const before=state.bag[id],message=consume(state,id);update(message);
   audio.play(before>state.bag[id]?'pickup':'denied');return
 }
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
 show('Character   /   Courier','Power armor','',[['Return to yard.',hide,'gold']],
 '<div class="readout">HP '+state.hp+'/'+state.maxHP+' · AC '+state.ac+'</div>'+
 '<div class="suits"><figure><canvas width="480" height="850" id="green"></canvas><figcaption>Front</figcaption></figure><figure><canvas width="480" height="850" id="back"></canvas><figcaption>Rear</figcaption></figure></div>'+
 '<div class="sizes" aria-label="Character scale"></div>','compare',back);
 for(const [id,sprite] of [['green',art.light],['back',art.rear[0]]]){
   const g=$('#'+id).getContext('2d');g.imageSmoothingQuality='high';
   const w=820*sprite.width/sprite.height;
   g.drawImage(sprite,(480-w)/2,844-820,w,820);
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
$('#slot').onclick=()=>{if(ready&&!modal.open)useItem(state.held)};
$('#monitor').onclick=()=>{if(ready){startAudio();log()}};
