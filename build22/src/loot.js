'use strict';
function openLoot(){
 const f=searchableCorpse(state);
 if(f)loot22('enemy','Radscorpion',f.loot ||= {});
}
function openCacheLoot21(){
 loot22('cache','Supply drums',state.cacheBag ||= state.searched?{}:defaultCache21());
}
const people22=['keeper','cook','clerk','fitter','walker21'];
function person22(id){return id==='walker21'?walker19:targets[id]}
function name22(id){return id==='walker21'?'Dusty':id==='keeper'?'Ma Tibbett':targets[id].name}
function pick22(){
 if(state.room||inBattle()||!canManage())return;
 show('Skilldex   /   Steal '+skillVal16('steal')+'%','Whose pockets?', 'Taking or planting an item risks being caught.',
 people22.map(id=>[name22(id),()=>{hide();approach22(id)}]).concat([['Cancel',hide]]));
}
function approach22(id){
 if(!canManage()||state.room||inBattle()||!people22.includes(id))return;
 const t=person22(id),q=id==='keeper'?npc:t;
 const y=q.feet||q.y;
 // Prefer an approach beside the person, with space for both silhouettes.
 const spots=cells.map(cell=>({cell,d:dist(cell.x-q.x,cell.y-y)}))
   .filter(({cell,d})=>d>=86&&d<=187&&(!hasHostile()||cell!==state.combat.foe.cell))
   .map(({cell,d})=>({cell,score:Math.abs(d-124)+Math.abs(cell.y-y)*1.6+dist(player.x-cell.x,player.y-cell.y)*.3}));
 spots.sort((a,b)=>a.score-b.score);
 const match=spots.find(({cell})=>player.cell===cell||accessiblePath(player.cell,cell).length);
 if(!match)return warn('No clear approach to '+name22(id)+'.');
 navigate(match.cell,'steal:'+id);
}
function pockets22(id){
 if(!people22.includes(id)||inBattle()||state.room||!canManage())return;
 const t=person22(id),q=id==='keeper'?npc:t;
 if(dist(player.x-q.x,player.y-(q.feet||q.y))>190)return warn('Move closer to '+name22(id)+'.');
 const merchant=(state.merchants ||= defaultMerchants21())[id];
 const bags=state.pockets22 ||= {cook:{soda:1},fitter:{ammo:6},walker21:{shot:1}};
 loot22(id,name22(id),merchant?merchant.bag:bags[id],true,merchant||bags[id]);
}
function loot22(id,name,stock,steal=false,wallet=stock){
 if(!ready||inBattle()||state.ending||state.room||!stock)return;
 const catalog={caps:{name:'Bottle caps',description:'Currency for trading at the station.'},...goods};
 const eligible=k=>Object.hasOwn(catalog,k)&&k!=='key'&&k!=='tag';
 const count=(side,k)=>k==='caps'?((side?wallet:state).caps||0):side?(stock[k]||0):loose16(state,k);
 const list=side=>Object.keys(catalog).filter(k=>eligible(k)&&count(side,k)>0);
 let page=[0,0],focus=1,tries=0,qty=null,closed=false;
 hint('');pointer=null;startAudio();audio.play('lootOpen');
 modal.className='loot22';modal.setAttribute('aria-label',(steal?'Steal from ':'Search ')+name);
 const close=()=>{
  if(closed)return;
  closed=true;pane.onkeydown=null;modal.removeAttribute('aria-label');hide();renderVitals();renderSlot();
 };
 const cancel=()=>{if(qty){qty.remove();qty=null;base.inert=false;done.focus()}else close()};
 onExit=cancel;
 pane.innerHTML='<div class="lootBase"><canvas class="face" width="240" height="368"></canvas><canvas class="face right" width="240" height="368"></canvas>'+
 '<div class="notice" aria-live="polite"></div><div class="stamp"></div>'+
 [0,1].map(s=>'<section tabindex="0" class="well '+(s?'right':'')+'" aria-label="'+(s?name:'Your pack')+'"></section>'+
 [-1,1].map(d=>'<button class="hw scroll '+(s?'right ':'')+(d>0?'down':'')+'" data-side="'+s+'" data-step="'+d+'" aria-label="'+(s?name:'Pack')+(d>0?' down':' up')+'"></button>').join('')).join('')+
 (steal?'<div class="lock" title="No bulk transfer while stealing"></div>':'<button class="hw take" aria-label="Take All" title="Take All"></button>')+
 '<button class="hw done" aria-label="Done" title="Done (Enter or Esc)"></button></div>';
 const base=pane.firstChild,panels=[...base.querySelectorAll('.well')],done=base.querySelector('.done'),take=base.querySelector('.take'),notice=base.querySelector('.notice');
 base.querySelector('.stamp').textContent=name;
 const faces=base.querySelectorAll('canvas');
 castFrame(faces[0].getContext('2d'),playerSkin(),2,0,120,326,279);
 const g=faces[1].getContext('2d');
 if(id==='enemy')g.drawImage(art.rad,14*256,3*205,256,205,0,88,240,192);
 else if(id==='cache')g.drawImage($('#plate'),1380,660,258,233,0,77,240,217);
 else castFrame(g,id==='keeper'?'Enclave':person22(id).skin,3,0,120,326,279);
 function tell(text){
  notice.replaceChildren();
  const line=document.createElement('strong');
  line.textContent=steal?'Steal '+skillVal16('steal')+'%':'Wt '+totalWeight21()+'/'+carryWeight21();
  notice.append(line,document.createElement('br'),text);
 }
 const start=()=>tell(steal?'Taking or planting larger stacks is riskier.':'Drag between columns or click an item.');
 function redraw(){
  for(const s of [0,1]){
   const items=list(s),col=panels[s],max=Math.max(0,items.length-6);
   page[s]=limit(page[s],0,max);
   col.innerHTML=items.slice(page[s],page[s]+6).map(k=>{
    const n=count(s,k);
    return '<button type="button" draggable="true" data-side="'+s+'" data-loot="'+k+'" aria-label="'+(s?'Take ':steal?'Plant ':'Store ')+catalog[k].name+' ×'+n+'">'+(k==='caps'?'<span class="lootArt money22"></span>':icon(k))+(n>1?'<b>×'+n+'</b>':'')+'</button>';
   }).join('')||'<span class="empty">Empty</span>';
   for(const btn of base.querySelectorAll('.scroll[data-side="'+s+'"]')){
    const step=+btn.dataset.step;
    btn.disabled=step<0?page[s]===0:page[s]===max;
    btn.onclick=()=>scroll(s,step);
   }
  }
  if(take)take.disabled=!list(1).length;
  const items=[...base.querySelectorAll('[data-loot]')];
  for(const b of items){
   const s=+b.dataset.side,k=b.dataset.loot;
   b.onclick=()=>request(s,k);
   b.onpointerenter=b.onfocus=()=>{focus=s;tell(catalog[k].name+' · '+count(s,k)+' × '+(weights16[k]||0)+' lb')};
  }
  wireItemDrag(items,panels,(b,t)=>t!==panels[+b.dataset.side],b=>request(+b.dataset.side,b.dataset.loot));
  for(const b of items)b.oncontextmenu=e=>{
   e.preventDefault();const k=b.dataset.loot;
   tell(catalog[k].name+' · '+catalog[k].description);
  };
 }
 function scroll(s,n){if(qty)return;focus=s;page[s]+=n;redraw()}
 function valid(s,k,n){
  return !closed&&modal.open&&base.isConnected&&eligible(k)&&Number.isInteger(n)&&n>=1&&n<=count(s,k);
 }
 function move(s,k,n){
  const [from,to]=k==='caps'?(s?[wallet,state]:[state,wallet]):s?[stock,state.bag]:[state.bag,stock];
  from[k]-=n;to[k]=(to[k]||0)+n;
  if(id==='cache')state.searched=list(1).length===0;
 }
 function transfer(s,k,n){
  if(!valid(s,k,n))return;
  if(steal){
   const penalty=tries++*5+Math.min(25,2*(weights16[k]||0))+Math.min(30,Math.ceil(Math.log2(n))*3);
   const r=skillRoll16('steal',(state.sneak?15:0)-penalty);
   if(!r.ok){
    state.sneak=false;audio.play('denied');close();
    spawnFloat16(id==='keeper'?npc:person22(id),'Hands off!','bark');
    update(name+' caught you. Nothing changed hands.');return;
   }
  }
  move(s,k,n);audio.play('pickup');
  const message=(steal?(s?'Stole ':'Planted '):(s?'Took ':'Stored '))+catalog[k].name+(n>1?' ×'+n:'')+'.';
  update(message);redraw();tell(message);
 }
 function request(s,k){
  if(qty||!valid(s,k,1))return;
  const max=count(s,k);
  if(max===1)return transfer(s,k,1);
  base.inert=true;qty=document.createElement('div');qty.className='amount';qty.setAttribute('role','group');
  qty.innerHTML=catalog[k].name+' ×'+max+'<input type="number" aria-label="Quantity" min="1" max="'+max+'" value="1"><input aria-label="Adjust quantity" type="range" min="1" max="'+max+'" value="1"><button>All</button><button>Done</button><button>Cancel</button>';
  pane.append(qty);
  const [v,r]=qty.querySelectorAll('input'),[all,ok,no]=qty.querySelectorAll('button');
  v.oninput=()=>r.value=v.value;r.oninput=()=>v.value=r.value;
  all.onclick=()=>v.value=r.value=max;
  ok.onclick=()=>{const n=Number(v.value);if(!valid(s,k,n)){v.focus();v.reportValidity();return}cancel();transfer(s,k,n)};
  no.onclick=cancel;v.focus();v.select();
 }
 for(const [s,col] of panels.entries()){
  col.onwheel=e=>{e.preventDefault();scroll(s,Math.sign(e.deltaY))};
  col.onpointerenter=col.onfocus=()=>{focus=s};
 }
 if(take)take.onclick=()=>{
  const items=list(1);if(closed||qty||!items.length)return;
  for(const k of items)move(1,k,count(1,k));
  audio.play('pickup');update('Took everything from '+name+'.');close();
 };
 done.onclick=close;
 base.parentNode.onkeydown=function keys(e){
  if(!base.isConnected){pane.onkeydown=null;return}
  if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();(qty?qty.querySelectorAll('button')[1]:done).click();return}
  if(qty)return;
  const n=({Home:-100,End:100,PageUp:-6,PageDown:6,ArrowUp:-1,ArrowDown:1})[e.key];
  if(n){e.preventDefault();scroll(focus,n);panels[focus].focus({preventScroll:true})}
 };
 redraw();start();
 const present=()=>{present20();done.focus({preventScroll:true})};
 if(motion20?.contact)motion20.present=present;
 else present();
}
async function fullscreen22(){
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
 }catch{update('Fullscreen unavailable. Try F11 in a desktop browser.')}
}
document.addEventListener('fullscreenchange',()=>requestAnimationFrame(fit));
// Tile the metal between the outer knob and the instrument frame at any aspect ratio.
(()=>{
 const pic=new Image(),root=document.documentElement;
 pic.onload=()=>{
  const cut=(x,w,name)=>{
   const c=document.createElement('canvas');c.width=w;c.height=214;
   c.getContext('2d').drawImage(pic,x,938,w,214,0,0,w,214);
   root.style.setProperty(name,'url('+c.toDataURL()+')');
  };
  cut(0,116,'--knob22');cut(116,53,'--edge22');cut(78,34,'--rail22');
 };
 pic.src=getComputedStyle(root).getPropertyValue('--loot22').match(/data:image[^"')]+/)[0];
})();