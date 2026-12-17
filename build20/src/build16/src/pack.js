// Quantities in hands are reservations against the existing bag, never extra stock.
const ratings16={
 power:[[18,80],[12,60],[10,40],[20,50]],leather:[[0,20],[0,20],[0,10],[0,20]],
 jacket:[[0,20],[0,10],[0,10],[0,20]],combat:[[8,60],[4,30],[4,50],[6,40]]
};
const weights16={power:85,leather:8,jacket:5,combat:20,shot:0,super:0,soda:1,wrench:3,radio:2,key:0,tag:0,tail:20};
function amount16(s,i){return s.hands[i]?Math.min(s.bag[s.hands[i]]||0,s.reserved?.[i]||1):0}
function loose16(s,id){
 return (s.bag[id]||0)-(s.armor===id?1:0)-s.hands.reduce((n,h,i)=>n+(h===id?amount16(s,i):0),0);
}
function deduct16(s,id,i){
 if(!s.reserved)s.reserved=[amount16(s,0),amount16(s,1)];
 if(i>=0&&s.hands[i]===id){
  if(--s.reserved[i]<=0){s.reserved[i]=0;s.hands[i]=null;}
 }
}
function inventory(selection){
 hint('');pointer=null;
 let command=false,chosen=null,hover=null,angle=2,gesture,ignore=false,closePopup=null;
 const held=i=>state.hands[i];
 state.reserved=state.hands.map((_,i)=>amount16(state,i));
 modal.className='inventory sixteen';
 pane.innerHTML=`<div class="bag16" role="group" aria-label="Inventory">
  <div class="inv-pack" data-bin="pack" role="group" aria-label="Your pack"></div>
  <button id="up16" aria-label="Scroll pack up" class="bag-arrow"></button><button id="down16" aria-label="Scroll pack down" class="bag-arrow"></button>
  <button class="inv-portrait" data-bin="self" title="Turn portrait · Drag a medical item here to use"><canvas width="440" height="680"></canvas></button>
  <button class="inv-armor" data-bin="armor"></button>
  <button class="inv-select" data-bin="0" data-hand="0"></button><button class="inv-select" data-bin="1" data-hand="1"></button>
  <div class="inv-display" role="status"></div>
  <button class="inv-done" title="Close inventory (Esc)" aria-label="Done"></button>
  <div class="popup16" hidden></div>
 </div>`;
 const root=$('.bag16'),pack=$('.inv-pack'),screen=$('.inv-display'),popup=$('.popup16'),up=$('#up16'),down=$('#down16');
 const portrait=$('.inv-portrait'),worn=$('.inv-armor'),slots=[...root.querySelectorAll('.inv-select')];
 const stat=(k,v)=>'<div class="inv-stat"><span>'+k+'</span><span>'+v+'</span></div>';
 const weight=()=>order(state).reduce((n,k)=>n+state.bag[k]*weights16[k],0);
 const slotName=i=>'Item '+(i+1);
 const name=id=>goods[id]?.name;
 function paint(){
  const cv=portrait.firstChild,g=cv.getContext('2d');
  g.clearRect(0,0,440,680);g.imageSmoothingQuality='high';
  castFrame(g,playerSkin(),angle,0,220,603,554);
  cv.dataset.skin=playerSkin();cv.dataset.row=angle;
 }
 function stats(){
  const d=CharacterStats.open(state);
  const values=[['Hit Points',state.hp+'/'+state.maxHP],['Armor Class',state.ac+(state.combat.guard||0)]];
  const res=[[state.dt,state.dr],...(ratings16[state.armor]||Array(4).fill([0,0]))];
  ['Normal','Laser','Fire','Plasma','Explode'].forEach((n,i)=>values.push([n,res[i].join('/')+'%']));
  const hands=state.hands.map((id,i)=>{
    const m=id?null:currentMode(i?'kick':'punch');
    const desc=id?(goods[id].heal?'Restore '+goods[id].heal+' HP':goods[id].kind):'Dmg '+m.minDamage+'–'+m.maxDamage+'&nbsp;&nbsp;&nbsp;Rng 1';
    return '<hr><div class="equip16">'+(id?name(id)+(amount16(state,i)>1?' ×'+amount16(state,i):''):m.name)+'<div>'+desc+'</div></div>';
  }).join('');
  screen.innerHTML='<h3>Courier</h3><hr><div class="read16">'+d.special.map(({code,value},i)=>
   '<span>'+code+'</span><span>'+value+'</span><span class="'+(i>=2?'rating':'')+'">'+values[i][0]+'</span><span class="num">'+values[i][1]+'</span>').join('')+
   '</div>'+hands+'<div class="weight16">Total Wt '+weight()+'/'+d.derived.find(o=>o.id==='carryWeight').value+'</div>';
 }
 const action=(label,fn,cls='')=>({label,fn,cls});
 function actions(src){
  const id=src.dataset.loot,item=goods[id],bin=src.dataset.bin;
  const list=[];
  if(item.kind==='Armor')list.push(action(bin==='armor'?'Unequip':'Equip',()=>move(src,bin==='armor'?pack:worn),'inv-use'));
  else{
   if(item.heal)list.push(action('Use on self',()=>self(src),'inv-use'));
   else if(id==='tail')list.push(action('Inspect',()=>inspectLootItem(id,()=>inventory(id)),'inv-use'));
   else if(item.verb&&!inBattle())list.push(action(item.verb,()=>useItem(id),'inv-use'));
   if(bin!=='pack')list.push(action('Return to pack',()=>move(src,pack),'return16'));
   if(item.equippable!==false)slots.forEach((b,i)=>{
    if(b!==src)list.push(action((bin==='pack'?'Equip ':'Swap to ')+slotName(i),()=>move(src,b),'give16'));
   });
  }
  return list;
 }
 function button(act,where){
  const b=document.createElement('button');b.textContent=act.label;b.className=act.cls;
  b.onclick=e=>{e.stopPropagation();if(closePopup)closePopup();act.fn()};
  where.append(b);return b;
 }
 function details(src,controls=false){
  const id=src.dataset.loot,item=goods[id];if(!item)return stats();
  let text='<h3>'+item.name+'</h3><hr>'+stat(item.kind,weights16[id]+' lb');
  if(item.kind==='Armor'){
   const removing=state.armor===id,next=protection(state,removing?null:id);
   text+='<hr>'+(removing?'Vault 13 suit':'If equipped')+stat('Armor Class',next.ac)+stat('Normal DT / DR',next.dt+' / '+next.dr+'%')+stat('Strength',next.strength);
  }else text+=stat('Carried',state.bag[id]);
  screen.innerHTML=text+'<hr><div class="description">'+item.description+'</div><div class="commands16"></div>';
  if(controls)actions(src).forEach(a=>button(a,screen.lastChild));
 }
 function scrollState(){
  const focused=document.activeElement;
  up.disabled=pack.scrollTop<1;down.disabled=pack.scrollTop+pack.clientHeight>=pack.scrollHeight-1;
  if((focused===up||focused===down)&&focused.disabled)root.focus({preventScroll:true});
 }
 function scroll(n){pack.scrollTop+=n*pack.clientHeight/6;scrollState();audio.play('tick')}
 up.onclick=()=>scroll(-1);down.onclick=()=>scroll(1);pack.onscroll=scrollState;
 pack.onwheel=e=>{e.preventDefault();scroll(Math.sign(e.deltaY))};
 function mark(src){
  chosen=src;
  for(const b of root.querySelectorAll('[data-loot]'))b.setAttribute('aria-pressed',String(b===src));
  if(src)details(src,true);else stats();
 }
 function label(b,id,count,fallback){
  b.dataset.loot=id||'';b.innerHTML=id?icon(id)+(count>1?'<small>×'+count+'</small>':''):'';
  b.setAttribute('aria-label',id?(fallback?fallback+', ':'')+name(id)+', quantity '+count:fallback);
  b.setAttribute('aria-pressed','false');
 }
 function draw(){
  const y=pack.scrollTop;chosen=hover=null;pack.replaceChildren();
  for(const id of Object.keys(state.bag).reverse()){
   const n=loose16(state,id);if(n<1||!goods[id])continue;
   const b=document.createElement('button');b.dataset.bin='pack';label(b,id,n,'');pack.append(b);
  }
  label(worn,state.armor,1,state.armor?'Worn':'Empty armor slot');
  slots.forEach((b,i)=>{label(b,held(i),amount16(state,i),slotName(i));b.classList.toggle('active16',i===state.active)});
  pack.scrollTop=y;paint();stats();scrollState();
 }
 function commit(cue='drop'){
  draw();root.focus({preventScroll:true});renderVitals();renderSlot();if(ready)renderScene16();audio.play(cue);
 }
 function self(src){
  const id=src.dataset.loot;if(!goods[id]?.heal)return;
  const hp=state.hp;const msg=consume(state,id,Number(src.dataset.bin));
  update(msg);commit(state.hp>hp?'pickup':'denied');
 }
 function quantity(id,max,apply){
  if(max<=1){apply(max);return}
  popup.className='popup16 quantity';popup.hidden=false;
  popup.innerHTML='<span>'+name(id)+' ×'+max+'</span><section><button aria-label="Less">−</button><input aria-label="Quantity" type="number" min="1" max="'+max+'" value="1"><button aria-label="More">+</button><button>All</button></section><section><button>Done</button><button>Cancel</button></section>';
  const input=popup.querySelector('input');
  const n=()=>Math.min(max,Math.max(1,Math.floor(Number(input.value)||1)));
  const cancel=closePopup=()=>{popup.hidden=true;closePopup=null;popup.replaceChildren()};
  function accept(){const v=n();cancel();apply(v)}
  const fns=[()=>input.value=Math.max(1,n()-1),()=>input.value=Math.min(max,n()+1),()=>input.value=max,accept,cancel];
  popup.querySelectorAll('button').forEach((b,i)=>b.onclick=fns[i]);
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();accept()}};
  input.focus();input.select();
 }
 function legal(src,tgt){
  if(!src||!tgt||src===tgt)return false;
  const from=src.dataset.bin,to=tgt.dataset.bin,item=goods[src.dataset.loot];
  if(!item||!to)return false;
  if(to==='pack')return from!=='pack';
  if(to==='self')return !!item.heal;
  if(to==='armor')return item.kind==='Armor';
  return item.equippable!==false;
 }
 function move(src,tgt){
  if(!legal(src,tgt))return audio.play('denied');
  const id=src.dataset.loot,from=src.dataset.bin,to=tgt.dataset.bin;
  if(to==='self')return self(src);
  if(from==='armor'||to==='armor'){
   if(wear(state,to==='armor'?id:null))commit();
   return;
  }
  const i=Number(from),j=Number(to);
  if(from!=='pack'&&to!=='pack'){
    state.hands.reverse();state.reserved.reverse();state.active=j;return commit();
  }
  if(to==='pack')return quantity(id,amount16(state,i),n=>{
   state.reserved[i]-=n;if(!state.reserved[i])state.hands[i]=null;commit();
  });
  quantity(id,loose16(state,id),n=>{
   state.reserved[j]=(held(j)===id?amount16(state,j):0)+n;state.hands[j]=id;state.active=j;commit();
  });
 }
 function options(src,e){
  const list=[action('Examine',()=>mark(src)),...actions(src),action('Cancel',()=>mark(null))];
  popup.hidden=false;popup.className='popup16';popup.style.cssText='';
  closePopup=()=>{popup.hidden=true;popup.replaceChildren();popup.style.cssText='';closePopup=null};
  list.forEach(act=>button(act,popup));
  const b=root.getBoundingClientRect();
  popup.style.left=Math.max(0,Math.min(b.width-popup.offsetWidth,e.clientX-b.x+9))+'px';
  popup.style.top=Math.max(0,Math.min(b.height-popup.offsetHeight,e.clientY-b.y-12))+'px';
  audio.play('tick');
 }
 function endGesture(){
  if(!gesture)return;
  clearTimeout(gesture.timer);gesture.ghost?.remove();gesture.target?.classList.remove('over16');root.classList.remove('moving16');
  if(root.hasPointerCapture(gesture.pointer))root.releasePointerCapture(gesture.pointer);
  gesture=null;
 }
 function at(e){return document.elementFromPoint(e.clientX,e.clientY)}
 root.onpointerdown=e=>{
  ignore=false;
  if(e.button!==0||e.target.closest('.popup16'))return;
  if(closePopup){closePopup();ignore=true;return}
  const src=e.target.closest('[data-loot]');if(!src?.dataset.loot)return;
  endGesture();
  gesture={src,pointer:e.pointerId,x:e.clientX,y:e.clientY};
  gesture.timer=setTimeout(()=>{
   if(!gesture)return;gesture.menu=true;ignore=true;root.setPointerCapture(e.pointerId);options(src,e);
  },385);
 };
 root.onpointermove=e=>{
  if(!gesture)return;
  const q=gesture;
  if(q.menu){
   const b=at(e)?.closest('.popup16 button');
   for(const opt of popup.children)opt.classList.toggle('hot16',opt===b);return;
  }
  if(!q.ghost&&Math.hypot(e.clientX-q.x,e.clientY-q.y)>5){
   clearTimeout(q.timer);if(command)return;
   root.setPointerCapture(e.pointerId);ignore=true;
   q.ghost=document.createElement('div');q.ghost.className='ghost16';q.ghost.innerHTML=icon(q.src.dataset.loot);
   root.append(q.ghost);root.classList.add('moving16');audio.play('pickup');
  }
  if(!q.ghost)return;
  q.ghost.style.left=e.clientX+'px';q.ghost.style.top=e.clientY+'px';
  q.target?.classList.remove('over16');
  const hit=at(e),t=hit?.closest('.inv-pack')||hit?.closest('[data-bin]');
  q.target=legal(q.src,t)?t:null;q.target?.classList.add('over16');
 };
 root.onpointerup=e=>{
  if(!gesture)return;
  const q=gesture,b=at(e)?.closest('.popup16 button');
  endGesture();
  if(q.menu&&b)b.click();else if(q.ghost)move(q.src,q.target);
 };
 root.onpointercancel=endGesture;
 root.oncontextmenu=e=>{
  e.preventDefault();endGesture();if(closePopup)return closePopup();
  command=!command;root.classList.toggle('command16',command);
  mark(null);audio.play('tick');const src=e.target.closest('[data-loot]');
  if(command&&src?.dataset.loot)details(src);
 };
 root.onpointerover=e=>{
  const src=e.target.closest('[data-loot]');
  if(!gesture&&!closePopup&&!chosen&&src?.dataset.loot){hover=src;details(src)}
 };
 root.onpointerout=e=>{
  if(!gesture&&!closePopup&&!chosen&&hover&&!hover.contains(e.relatedTarget)){hover=null;stats()}
 };
 root.onclick=e=>{
  if(ignore||closePopup||e.target.closest('.commands16,.popup16,.bag-arrow'))return;
  const b=e.target.closest('[data-bin]');
  if(command){
   if(b===portrait){angle=(angle+1)%6;paint();audio.play('tick');return}
   if(b?.dataset.loot){audio.play('tick');mark(chosen===b?null:b)}
   else if(!e.target.closest('.inv-display'))mark(null);
   return;
  }
  if(b===portrait){
   if(chosen&&goods[chosen.dataset.loot]?.heal)return self(chosen);
   angle=(angle+1)%6;paint();audio.play('tick');return;
  }
  if(chosen&&b&&b.dataset.bin!=='pack'&&legal(chosen,b))return move(chosen,b);
  if(b&&slots.includes(b)){state.active=slots.indexOf(b);renderSlot();slots.forEach((s,i)=>s.classList.toggle('active16',i===state.active))}
  if(b?.dataset.loot){audio.play('select');mark(chosen===b?null:b)}
  else if(!e.target.closest('.inv-display'))mark(null);
 };
 function exitPack(){
  endGesture();
  if(closePopup)return closePopup();
  audio.play('ui');hide();
 }
 $('.inv-done').onclick=e=>{e.stopPropagation();endGesture();if(closePopup)closePopup();audio.play('ui');hide()};
 root.dismissPopup16=()=>{if(closePopup){closePopup();return true}return false};
 onExit=exitPack;
 root.onkeydown=e=>{
  if(!modal.open||closePopup)return;
  const step={Home:-10000,End:10000,PageUp:-6,PageDown:6,ArrowUp:-1,ArrowDown:1}[e.key];
  if(step){e.preventDefault();scroll(step)}
  if(e.key.toLowerCase()==='i'){e.preventDefault();exitPack()}
 };
 if(!modal.open)modal.showModal();
 draw();root.tabIndex=-1;root.focus({preventScroll:true});
 if(selection)mark(pack.querySelector('[data-loot="'+selection+'"]'));
}
